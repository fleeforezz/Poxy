package com.poxy.service;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;

/** Các tác vụ định kỳ. Khóa Redis ngắn hạn giúp chỉ một instance chạy mỗi lượt khi scale ngang. */
@Component
@RequiredArgsConstructor
public class LifecycleScheduler {
    private static final Logger log = LoggerFactory.getLogger(LifecycleScheduler.class);

    private final OrderService orderService;
    private final VpsService vpsService;
    private final StringRedisTemplate redis;

    @Scheduled(fixedDelay = 60_000, initialDelay = 30_000)
    public void expireOrders() {
        if (lock("lock:expire-orders", 50)) {
            run(orderService::expirePendingOrders);
        }
    }

    @Scheduled(fixedDelay = 300_000, initialDelay = 60_000)
    public void vpsLifecycle() {
        if (lock("lock:vps-lifecycle", 250)) {
            run(vpsService::runLifecycle);
        }
    }

    private boolean lock(String key, long ttlSeconds) {
        return Boolean.TRUE.equals(redis.opsForValue().setIfAbsent(key, "1", Duration.ofSeconds(ttlSeconds)));
    }

    private void run(Runnable r) {
        try {
            r.run();
        } catch (Exception e) {
            log.error("Scheduled task failed", e);
        }
    }
}
