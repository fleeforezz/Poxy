create table users (
    id uuid primary key,
    email varchar(255) not null unique,
    password_hash varchar(255) not null,
    full_name varchar(120) not null,
    role varchar(20) not null,
    student_verified boolean not null default false,
    status varchar(20) not null,
    created_at timestamptz not null
);

create table nodes (
    id uuid primary key,
    name varchar(64) not null unique,
    api_base_url varchar(255) not null,
    token_id varchar(128) not null,
    token_secret_enc text not null,
    default_storage varchar(64) not null,
    public_bridge varchar(32) not null,
    nat_bridge varchar(32),
    max_vcpu int not null,
    max_ram_mb int not null,
    active boolean not null default true
);

create table os_templates (
    id uuid primary key,
    node_id uuid not null references nodes (id),
    name varchar(100) not null,
    slug varchar(50) not null,
    vm_type varchar(10) not null,
    proxmox_template_vmid int not null,
    default_user varchar(32) not null,
    active boolean not null default true
);

create table plans (
    id uuid primary key,
    code varchar(50) not null unique,
    name varchar(100) not null,
    vm_type varchar(10) not null,
    vcpu int not null,
    ram_mb int not null,
    disk_gb int not null,
    bandwidth_mbps int not null,
    price_monthly bigint not null,
    student_discount_pct int not null default 0,
    active boolean not null default true
);

create table ip_pools (
    id uuid primary key,
    node_id uuid not null references nodes (id),
    ip_type varchar(16) not null,
    ip_address varchar(45) not null,
    cidr_prefix int not null,
    gateway varchar(45) not null,
    status varchar(20) not null,
    reserved_order_id uuid,
    reserved_until timestamptz,
    vps_id uuid,
    constraint uq_ip_node_address unique (node_id, ip_address)
);
create index idx_ip_pools_lookup on ip_pools (node_id, ip_type, status);

create table orders (
    id uuid primary key,
    order_code varchar(32) not null unique,
    user_id uuid not null references users (id),
    order_type varchar(20) not null,
    plan_id uuid not null references plans (id),
    os_template_id uuid references os_templates (id),
    target_vps_id uuid,
    ip_pool_id uuid,
    hostname varchar(64),
    ssh_public_key text,
    months int not null,
    total_amount bigint not null,
    status varchar(24) not null,
    payment_expires_at timestamptz not null,
    paid_at timestamptz,
    created_at timestamptz not null
);
create index idx_orders_user on orders (user_id, created_at desc);
create index idx_orders_status_exp on orders (status, payment_expires_at);

create table payment_transactions (
    id uuid primary key,
    order_id uuid not null references orders (id),
    provider varchar(32) not null,
    gateway_tx_id varchar(128) not null unique,
    amount bigint not null,
    raw_payload text,
    status varchar(24) not null,
    created_at timestamptz not null
);

create table vps_instances (
    id uuid primary key,
    user_id uuid not null references users (id),
    node_id uuid not null references nodes (id),
    plan_id uuid not null references plans (id),
    os_template_id uuid not null references os_templates (id),
    vmid int,
    hostname varchar(64) not null,
    ip_pool_id uuid,
    ssh_public_key text,
    root_password_enc text,
    status varchar(24) not null,
    expires_at timestamptz,
    suspended_at timestamptz,
    terminated_at timestamptz,
    created_at timestamptz not null
);
create index idx_vps_user on vps_instances (user_id, created_at desc);
create index idx_vps_status_exp on vps_instances (status, expires_at);

create table provisioning_jobs (
    id uuid primary key,
    vps_id uuid not null,
    order_id uuid,
    action varchar(32) not null,
    payload jsonb,
    status varchar(20) not null,
    attempts int not null default 0,
    error_message text,
    created_at timestamptz not null,
    updated_at timestamptz not null
);
create index idx_jobs_status on provisioning_jobs (status, created_at);
