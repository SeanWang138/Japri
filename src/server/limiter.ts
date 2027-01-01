type LimiterOptions = {
  limit: number;
  windowMs: number;
  maxKeys?: number;
};

export const createLimiter = ({ limit, windowMs, maxKeys = 10_000 }: LimiterOptions) => {
  const visits = new Map<string, { count: number; resetAt: number }>();

  return (key: string, now = Date.now()): boolean => {
    const visit = visits.get(key);
    if (visit && visit.resetAt > now) {
      visit.count += 1;
      return visit.count <= limit;
    }
    if (visits.size >= maxKeys) {
      for (const [stale, { resetAt }] of visits) if (resetAt <= now) visits.delete(stale);
      if (visits.size >= maxKeys) return false;
    }
    visits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  };
};
