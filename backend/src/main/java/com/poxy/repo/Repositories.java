package com.poxy.repo;

import com.poxy.domain.*;
import com.poxy.domain.Enums.*;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public final class Repositories {
    private Repositories() {}

    public interface UserRepository extends JpaRepository<User, UUID> {
        Optional<User> findByEmail(String email);
        boolean existsByEmail(String email);
    }

    public interface NodeRepository extends JpaRepository<Node, UUID> {
    }

    public interface PlanRepository extends JpaRepository<Plan, UUID> {
        List<Plan> findByActiveTrueOrderByPriceMonthlyAsc();
        boolean existsByCode(String code);
    }

    public interface OsTemplateRepository extends JpaRepository<OsTemplate, UUID> {
        List<OsTemplate> findByActiveTrue();
    }

    public interface IpPoolRepository extends JpaRepository<IpPool, UUID> {
        @Query(value = "select * from ip_pools where status = 'AVAILABLE' and ip_type = :type and node_id = :nodeId "
                + "order by ip_address limit 1 for update skip locked", nativeQuery = true)
        Optional<IpPool> lockNextAvailable(@Param("type") String type, @Param("nodeId") UUID nodeId);

        long countByStatusAndIpType(IpStatus status, IpType ipType);

        List<IpPool> findByReservedOrderId(UUID orderId);

        List<IpPool> findByStatus(IpStatus status);
    }

    public interface OrderRepository extends JpaRepository<PurchaseOrder, UUID> {
        List<PurchaseOrder> findByUserIdOrderByCreatedAtDesc(UUID userId);
        Optional<PurchaseOrder> findByIdAndUserId(UUID id, UUID userId);
        long countByUserIdAndStatus(UUID userId, OrderStatus status);
        List<PurchaseOrder> findByStatusAndPaymentExpiresAtBefore(OrderStatus status, Instant before);

        @Lock(LockModeType.PESSIMISTIC_WRITE)
        Optional<PurchaseOrder> findWithLockByOrderCode(String orderCode);
    }

    public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, UUID> {
        boolean existsByGatewayTxId(String gatewayTxId);
    }

    public interface VpsRepository extends JpaRepository<VpsInstance, UUID> {
        List<VpsInstance> findByUserIdAndStatusNotOrderByCreatedAtDesc(UUID userId, VpsStatus status);
        Optional<VpsInstance> findByIdAndUserId(UUID id, UUID userId);
        List<VpsInstance> findByStatusInAndExpiresAtBefore(List<VpsStatus> statuses, Instant before);
        List<VpsInstance> findByStatusAndSuspendedAtBefore(VpsStatus status, Instant before);
    }

    public interface JobRepository extends JpaRepository<ProvisioningJob, UUID> {
        List<ProvisioningJob> findTop10ByStatusOrderByCreatedAtAsc(JobStatus status);
        List<ProvisioningJob> findTop100ByOrderByCreatedAtDesc();

        @Modifying
        @Transactional
        @Query("update ProvisioningJob j set j.status = :to, j.updatedAt = :now where j.id = :id and j.status = :from")
        int transition(@Param("id") UUID id, @Param("from") JobStatus from, @Param("to") JobStatus to,
                       @Param("now") Instant now);

        @Modifying
        @Transactional
        @Query("update ProvisioningJob j set j.status = :to, j.updatedAt = :now where j.status = :from")
        int transitionAll(@Param("from") JobStatus from, @Param("to") JobStatus to, @Param("now") Instant now);
    }
}
