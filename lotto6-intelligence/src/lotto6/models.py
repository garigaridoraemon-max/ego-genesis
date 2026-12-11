"""予測モデル（研究対象）。

全モデルは「t回目の重み W[t] は M[:t]（t回目より前）だけから計算する」という
規約に従い、(n,43) の重み行列を返す（各行の和=1）。データリーク防止はテストで検証する。
モデルの存在自体は予測能力の証明ではない。採用可否はバックテストで判定する。
"""
from __future__ import annotations

import numpy as np

N = 43
P = 6 / N


def _norm(w: np.ndarray) -> np.ndarray:
    w = np.clip(w, 1e-12, None)
    return w / w.sum(axis=1, keepdims=True)


def _past_cumsum(M: np.ndarray) -> np.ndarray:
    """C[t] = M[:t].sum(0)。shape (n+1,43)。"""
    return np.vstack([np.zeros((1, M.shape[1])), np.cumsum(M, axis=0)])


def uniform(M: np.ndarray, **_) -> np.ndarray:
    return np.full(M.shape, 1 / N, dtype=float)


def frequency(M: np.ndarray, window: int = 100, beta: float = 1.0, **_) -> np.ndarray:
    """直近window回の出現回数^beta（beta>0: ホット, beta<0: コールド）。"""
    C = _past_cumsum(M)
    n = len(M)
    t = np.arange(n)
    lo = np.maximum(0, t - window)
    cnt = C[t] - C[lo]
    return _norm((cnt + 1.0) ** beta)


def ewma(M: np.ndarray, half_life: float = 50.0, beta: float = 1.0, **_) -> np.ndarray:
    """指数重み付き出現率（時系列重み付け）。"""
    lam = 0.5 ** (1 / half_life)
    n = len(M)
    W = np.empty((n, N))
    s = np.full(N, P)  # 事前値
    for t in range(n):
        W[t] = s
        s = lam * s + (1 - lam) * M[t]
    return _norm(W ** beta)


def bayes(M: np.ndarray, prior_strength: float = 500.0, **_) -> np.ndarray:
    """数字ごとの出現率に Beta(s*p, s*(1-p)) 事前分布を置いた事後平均。

    s が大きいほど一様（=H0）に縮小。s→∞ で uniform と一致。
    """
    C = _past_cumsum(M)[:-1]
    t = np.arange(len(M))[:, None]
    return _norm((C + prior_strength * P) / (t + prior_strength))


def gap(M: np.ndarray, beta: float = 0.5, **_) -> np.ndarray:
    """現在の未出現間隔^beta（beta>0: 「出遅れ」数字を重視。ギャンブラーの誤謬の検証用）。"""
    n = len(M)
    W = np.empty((n, N))
    last = np.full(N, -1)
    for t in range(n):
        W[t] = (t - last).astype(float) ** beta
        last[M[t] == 1] = t
    return _norm(W)


def cooccur(M: np.ndarray, window: int = 300, **_) -> np.ndarray:
    """前回の本数字と過去window回で共起した回数に比例。"""
    n = len(M)
    W = np.full((n, N), 1.0)
    Mi = M.astype(np.int32)
    for t in range(1, n):
        lo = max(0, t - 1 - window)
        H = Mi[lo:t - 1]
        prev = Mi[t - 1].astype(bool)
        co = H[H[:, prev].sum(axis=1) > 0].sum(axis=0) if len(H) else np.zeros(N)
        W[t] = co + 1.0
    return _norm(W)


def _ml_features(M: np.ndarray) -> np.ndarray:
    """(n,43,F) 各回・各数字の特徴量（t回目より前の情報のみ）。"""
    C = _past_cumsum(M)
    n = len(M)
    t = np.arange(n)
    feats = []
    for w in (10, 50, 200):
        lo = np.maximum(0, t - w)
        feats.append((C[t] - C[lo]) / np.maximum(t - lo, 1)[:, None] - P)
    g = np.empty((n, N))
    last = np.full(N, -1)
    for i in range(n):
        g[i] = np.log1p(i - last)
        last[M[i] == 1] = i
    feats.append(g - np.log1p(1 / P))
    prev = np.vstack([np.zeros((1, N)), M[:-1]])
    feats.append(prev - P)
    return np.stack(feats, axis=2)


def _fit_logreg(X: np.ndarray, y: np.ndarray, l2: float, iters: int = 200) -> np.ndarray:
    """L2正則化ロジスティック回帰（ニュートン法、numpyのみ）。"""
    Xb = np.hstack([np.ones((len(X), 1)), X])
    w = np.zeros(Xb.shape[1])
    w[0] = np.log(P / (1 - P))
    R = np.eye(len(w)) * l2
    R[0, 0] = 0
    for _ in range(iters):
        z = Xb @ w
        p = 1 / (1 + np.exp(-z))
        g = Xb.T @ (p - y) + R @ w
        H = (Xb * (p * (1 - p))[:, None]).T @ Xb + R
        step = np.linalg.solve(H, g)
        w -= step
        if np.abs(step).max() < 1e-8:
            break
    return w


def ml_logistic(M: np.ndarray, l2: float = 10.0, retrain_every: int = 100, min_train: int = 200, **_) -> np.ndarray:
    """ウォークフォワード学習のロジスティック回帰。t回目の予測は t より前で学習したモデルのみ使用。"""
    X = _ml_features(M)
    n, _, F = X.shape
    W = np.full((n, N), 1 / N)
    coef = None
    for t in range(n):
        if t >= min_train and (coef is None or (t - min_train) % retrain_every == 0):
            Xt = X[:t].reshape(-1, F)
            yt = M[:t].reshape(-1).astype(float)
            coef = _fit_logreg(Xt, yt, l2)
        if coef is not None:
            z = coef[0] + X[t] @ coef[1:]
            W[t] = 1 / (1 + np.exp(-z))
    return _norm(W)


def ensemble(M: np.ndarray, members: dict | None = None, **_) -> np.ndarray:
    """メンバーモデル重みの幾何平均。members: {name: params}。"""
    members = members or {"frequency": {}, "ewma": {}, "ml_logistic": {}}
    logs = [np.log(REGISTRY[k](M, **v)) for k, v in members.items()]
    return _norm(np.exp(np.mean(logs, axis=0)))


REGISTRY = {
    "uniform": uniform,
    "frequency": frequency,
    "ewma": ewma,
    "bayes": bayes,
    "gap": gap,
    "cooccur": cooccur,
    "ml_logistic": ml_logistic,
    "ensemble": ensemble,
}

# チューニング用の候補ハイパーパラメータ（チューニング期間のみで選ぶ）
GRID = {
    "uniform": [{}],
    "frequency": [{"window": w, "beta": b} for w in (20, 50, 100, 300, 1000) for b in (1.0, -1.0)],
    "ewma": [{"half_life": h, "beta": b} for h in (10, 30, 100, 300) for b in (1.0, 3.0, -1.0)],
    "bayes": [{"prior_strength": s} for s in (50, 200, 1000, 5000)],
    "gap": [{"beta": b} for b in (-0.5, -0.2, 0.2, 0.5)],
    "cooccur": [{"window": w} for w in (100, 300, 1000)],
    "ml_logistic": [{"l2": l} for l in (1.0, 100.0)],
}
