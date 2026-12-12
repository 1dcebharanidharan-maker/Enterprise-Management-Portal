/**
 * Docker seed entrypoint.
 * Runs inside the backend container where env vars are injected directly.
 * Does NOT load dotenv — env vars come from docker-compose environment block.
 */

'use strict';

const mysql  = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const BCRYPT_ROUNDS = 12;

const connConfig = {
  host:               process.env.DB_HOST     || 'localhost',
  port:               parseInt(process.env.DB_PORT, 10) || 3306,
  user:               process.env.DB_USER     || 'root',
  password:           process.env.DB_PASSWORD || '',
  multipleStatements: true,
};

async function run() {
  let conn;
  try {
    console.log('\n🔌  Connecting to MySQL at', connConfig.host + ':' + connConfig.port);
    conn = await mysql.createConnection(connConfig);
    console.log('✅  Connected');

    const dbName = process.env.DB_NAME || 'enterprise_management';
    await conn.execute(`USE \`${dbName}\``);
    console.log(`✅  Using database: ${dbName}`);

    // ── Check if already seeded ──────────────────────────────────────────────
    const [[{ cnt }]] = await conn.query('SELECT COUNT(*) AS cnt FROM users');
    if (cnt > 0) {
      console.log(`ℹ️   Database already seeded (${cnt} users found). Skipping.`);
      return;
    }

    // ── Clear any schema-inserted permission rows so IDs are deterministic ──
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('DELETE FROM role_permissions');
    await conn.query('DELETE FROM permissions');
    await conn.query('DELETE FROM roles');
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    // ── Roles ────────────────────────────────────────────────────────────────
    console.log('🌱  Seeding roles...');
    await conn.query(`
      INSERT INTO roles (id, name, description, is_system_role) VALUES
        (1,'ADMIN','Full system access',1),
        (2,'MANAGER','Department-level access',1),
        (3,'EMPLOYEE','Own profile access only',1)
    `);

    // ── Permissions ──────────────────────────────────────────────────────────
    console.log('🌱  Seeding permissions...');
    await conn.query(`
      INSERT INTO permissions (id, name, description, module, action) VALUES
        (1,'users:read','View users','users','read'),
        (2,'users:write','Create/update users','users','write'),
        (3,'users:delete','Delete users','users','delete'),
        (4,'users:restore','Restore users','users','restore'),
        (5,'departments:read','View departments','departments','read'),
        (6,'departments:write','Manage departments','departments','write'),
        (7,'departments:delete','Delete departments','departments','delete'),
        (8,'roles:read','View roles','roles','read'),
        (9,'roles:write','Manage roles','roles','write'),
        (10,'roles:delete','Delete roles','roles','delete'),
        (11,'dashboard:read','View dashboard','dashboard','read'),
        (12,'reports:read','View reports','reports','read'),
        (13,'reports:export','Export reports','reports','export'),
        (14,'activity_logs:read','View logs','activity','read'),
        (15,'notifications:read','View notifications','notifications','read'),
        (16,'notifications:write','Mark notifications','notifications','write'),
        (17,'attendance:read','View attendance','attendance','read'),
        (18,'attendance:write','Check in/out','attendance','write'),
        (19,'leave:read','View leave','leave','read'),
        (20,'leave:write','Create leave','leave','write'),
        (21,'leave:approve','Approve leave','leave','approve'),
        (22,'tasks:read','View tasks','tasks','read'),
        (23,'tasks:write','Assign tasks','tasks','write'),
        (24,'tasks:delete','Delete tasks','tasks','delete')
    `);

    // ── Role permissions (16 core + 8 module permissions) ────────────────────
    console.log('🌱  Seeding role permissions...');
    const adminPerms = Array.from({length:24},(_,i)=>`(1,${i+1})`).join(',');
    await conn.query(`INSERT INTO role_permissions (role_id,permission_id) VALUES ${adminPerms}`);
    await conn.query(`INSERT INTO role_permissions (role_id,permission_id) VALUES (2,1),(2,5),(2,6),(2,11),(2,12),(2,13),(2,15),(2,16),(2,17),(2,18),(2,19),(2,20),(2,21),(2,22),(2,23)`);
    await conn.query(`INSERT INTO role_permissions (role_id,permission_id) VALUES (3,15),(3,16),(3,17),(3,18),(3,19),(3,20),(3,22)`);

    // ── Departments ──────────────────────────────────────────────────────────
    console.log('🌱  Seeding departments...');
    await conn.query(`
      INSERT INTO departments (id, name, code, description, manager_id, status) VALUES
        (1,'Human Resources','HR','HR department',NULL,'active'),
        (2,'Information Technology','IT','IT department',NULL,'active'),
        (3,'Finance','FIN','Finance department',NULL,'active'),
        (4,'Operations','OPS','Operations department',NULL,'active'),
        (5,'Marketing','MKT','Marketing department',NULL,'active')
    `);

    // ── Users with real bcrypt hashes ────────────────────────────────────────
    console.log('🌱  Hashing passwords...');
    const adminHash    = await bcrypt.hash('Admin@1234',    BCRYPT_ROUNDS);
    const managerHash  = await bcrypt.hash('Manager@1234',  BCRYPT_ROUNDS);
    const employeeHash = await bcrypt.hash('Employee@1234', BCRYPT_ROUNDS);

    console.log('🌱  Seeding users...');
    const users = [
      [1,'EMP-00001','System Admin',   'admin@enterprise.com',         null,          adminHash,    null,1,'active'],
      [2,'EMP-00002','HR Manager',     'hr.manager@enterprise.com',    '+1-555-0102', managerHash,  1,   2,'active'],
      [3,'EMP-00003','IT Manager',     'it.manager@enterprise.com',    '+1-555-0103', managerHash,  2,   2,'active'],
      [4,'EMP-00004','Alice Johnson',  'alice@enterprise.com',         '+1-555-0104', employeeHash, 1,   3,'active'],
      [5,'EMP-00005','Bob Williams',   'bob@enterprise.com',           '+1-555-0105', employeeHash, 2,   3,'active'],
      [6,'EMP-00006','Carol Davis',    'carol@enterprise.com',         '+1-555-0106', employeeHash, 3,   3,'active'],
      [7,'EMP-00007','David Martinez', 'david@enterprise.com',         '+1-555-0107', employeeHash, 4,   3,'inactive'],
      [8,'EMP-00008','Eve Thompson',   'eve@enterprise.com',           '+1-555-0108', employeeHash, 5,   3,'active'],
    ];
    for (const u of users) {
      await conn.execute(
        `INSERT INTO users (id,employee_id,name,email,phone,password_hash,department_id,role_id,status,email_verified,email_verified_at) VALUES (?,?,?,?,?,?,?,?,?,1,NOW())`,
        u
      );
    }
    await conn.execute('ALTER TABLE users AUTO_INCREMENT = 9');

    // ── Assign managers ──────────────────────────────────────────────────────
    await conn.execute('UPDATE departments SET manager_id = 2 WHERE id = 1');
    await conn.execute('UPDATE departments SET manager_id = 3 WHERE id = 2');

    // ── Notifications ────────────────────────────────────────────────────────
    console.log('🌱  Seeding notifications...');
    await conn.query(`
      INSERT INTO notifications (user_id,title,message,type,is_read) VALUES
        (1,'Welcome, System Admin!','Your administrator account is ready.','success',1),
        (2,'Welcome!','Your manager account has been configured.','success',0),
        (3,'Welcome!','Your manager account has been configured.','success',0),
        (4,'Account Created','Welcome, Alice!','success',0),
        (5,'Account Created','Welcome, Bob!','success',0),
        (6,'Account Created','Welcome, Carol!','success',0),
        (7,'Account Created','Welcome, David!','success',0),
        (8,'Account Created','Welcome, Eve!','success',0),
        (7,'Account Status Changed','Your account has been set to inactive.','warning',0)
    `);

    // ── Activity logs ────────────────────────────────────────────────────────
    console.log('🌱  Seeding activity logs...');
    await conn.query(`
      INSERT INTO activity_logs (performed_by,affected_user,action,module,description,ip_address,created_at) VALUES
        (1,2,'CREATE_USER','users','Created user HR Manager (EMP-00002)','127.0.0.1',DATE_SUB(NOW(),INTERVAL 7 DAY)),
        (1,3,'CREATE_USER','users','Created user IT Manager (EMP-00003)','127.0.0.1',DATE_SUB(NOW(),INTERVAL 7 DAY)),
        (1,4,'CREATE_USER','users','Created user Alice Johnson (EMP-00004)','127.0.0.1',DATE_SUB(NOW(),INTERVAL 6 DAY)),
        (1,5,'CREATE_USER','users','Created user Bob Williams (EMP-00005)','127.0.0.1',DATE_SUB(NOW(),INTERVAL 6 DAY)),
        (1,NULL,'CREATE_DEPARTMENT','departments','Created department: HR','127.0.0.1',DATE_SUB(NOW(),INTERVAL 8 DAY)),
        (1,NULL,'CREATE_DEPARTMENT','departments','Created department: IT','127.0.0.1',DATE_SUB(NOW(),INTERVAL 8 DAY)),
        (1,7,'CHANGE_USER_STATUS','users','Changed David Martinez status to inactive','127.0.0.1',DATE_SUB(NOW(),INTERVAL 3 DAY))
    `);

    // ── Attendance + leave + tasks ──────────────────────────────────────────
    console.log('🌱  Seeding attendance, leave, and tasks...');
    await conn.query(`
      INSERT INTO attendance_records (user_id, work_date, check_in, check_out, check_in_ip, status)
      SELECT u.id, DATE_SUB(CURDATE(), INTERVAL n.n DAY),
             TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL n.n DAY), MAKETIME(9, 0 + (u.id % 3) * 7, 0)),
             TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL n.n DAY), MAKETIME(17, 30, 0)),
             '127.0.0.1',
             CASE WHEN (u.id + n.n) % 7 = 0 THEN 'late' ELSE 'present' END
      FROM users u
      CROSS JOIN (SELECT 1 AS n UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5) n
      WHERE u.deleted_at IS NULL AND u.role_id = 3
    `);
    await conn.query(`
      INSERT INTO leave_requests (user_id, leave_type, start_date, end_date, days, reason, status, reviewed_by, reviewed_at)
      VALUES (4, 'annual', DATE_ADD(CURDATE(), INTERVAL 10 DAY), DATE_ADD(CURDATE(), INTERVAL 14 DAY), 5, 'Family vacation planned in advance.', 'pending', NULL, NULL),
             (5, 'sick',   DATE_SUB(CURDATE(), INTERVAL 7 DAY),  DATE_SUB(CURDATE(), INTERVAL 6 DAY),  2, 'Flu recovery.', 'approved', 3, NOW())
    `);
    await conn.query(`
      INSERT INTO tasks (title, description, assigned_to, assigned_by, priority, status, due_date, completed_at)
      VALUES
        ('Prepare monthly HR report', 'Compile hiring and retention stats for the month.', 4, 2, 'high',   'in_progress', DATE_ADD(CURDATE(), INTERVAL 5 DAY),  NULL),
        ('Onboard new IT technician', 'Set up accounts, laptop, and orientation schedule.', 5, 3, 'medium', 'todo',         DATE_ADD(CURDATE(), INTERVAL 7 DAY),  NULL),
        ('Update security policy',    'Review and refresh the password and 2FA policy doc.', 6, 3, 'urgent', 'review',       DATE_ADD(CURDATE(), INTERVAL 2 DAY),  NULL),
        ('Archive Q3 invoices',       'Move scanned invoices into the archive system.',      6, 2, 'low',    'done',          DATE_SUB(CURDATE(), INTERVAL 3 DAY),  DATE_SUB(CURDATE(), INTERVAL 3 DAY)),
        ('Plan team building event',  'Shortlist venues and draft the budget.',             4, 2, 'medium', 'todo',         DATE_ADD(CURDATE(), INTERVAL 14 DAY), NULL)
    `);

    console.log('\n🎉  Docker seed complete!\n');
    console.log('Default credentials:');
    console.log('  Admin:    admin@enterprise.com       / Admin@1234');
    console.log('  Manager:  hr.manager@enterprise.com  / Manager@1234');
    console.log('  Employee: alice@enterprise.com        / Employee@1234\n');

  } catch (err) {
    console.error('\n❌  Seed failed:', err.message);
    if (err.sql) console.error('SQL:', err.sql);
    process.exit(1);
  } finally {
    if (conn) await conn.end();
  }
}

run();
