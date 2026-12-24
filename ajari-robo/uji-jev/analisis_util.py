from collections import Counter
def kappa(p):
    n = len(p); po = sum(a == b for a, b in p) / n; A, B = Counter(a for a, _ in p), Counter(b for _, b in p)
    pe = sum(A[k] * B[k] for k in A) / n**2; return (po - pe) / (1 - pe) if pe < 1 else float("nan")
