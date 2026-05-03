import Redis from "ioredis";

export type RedisClient = Redis;

export const createRedisClient = (redisUrl = process.env.REDIS_URL): RedisClient => {
  if (!redisUrl) {
    throw new Error("REDIS_URL is required");
  }

  return new Redis(redisUrl, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
  });
};
