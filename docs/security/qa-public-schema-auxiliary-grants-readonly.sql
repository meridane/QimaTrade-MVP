-- QimaTrade auxiliary privilege audit for an explicitly authorized non-production DB.
-- Read-only catalog inspection only. No DDL, DML, GRANT, REVOKE or policy changes.
-- Do not run against Production as part of this characterization task.

BEGIN TRANSACTION READ ONLY;

-- Schema-level privileges can enable access independently of table ACLs.
SELECT
  'anon'::text AS role_name,
  has_schema_privilege('anon', 'public', 'USAGE') AS schema_usage,
  has_schema_privilege('anon', 'public', 'CREATE') AS schema_create
UNION ALL
SELECT
  'authenticated',
  has_schema_privilege('authenticated', 'public', 'USAGE'),
  has_schema_privilege('authenticated', 'public', 'CREATE');

-- Sequence privileges are separate from table privileges.
SELECT
  n.nspname AS schema_name,
  c.relname AS sequence_name,
  pg_get_userbyid(c.relowner) AS owner,
  has_sequence_privilege('anon', c.oid, 'USAGE') AS anon_usage,
  has_sequence_privilege('anon', c.oid, 'SELECT') AS anon_select,
  has_sequence_privilege('anon', c.oid, 'UPDATE') AS anon_update,
  has_sequence_privilege('authenticated', c.oid, 'USAGE') AS authenticated_usage,
  has_sequence_privilege('authenticated', c.oid, 'SELECT') AS authenticated_select,
  has_sequence_privilege('authenticated', c.oid, 'UPDATE') AS authenticated_update
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'S'
ORDER BY c.relname;

-- Explicit default privileges in public. An empty result means no custom
-- default-ACL entry is recorded here; it does not imply that no defaults exist.
SELECT
  coalesce(n.nspname, '<global>') AS schema_name,
  owner_role.rolname AS object_creator,
  CASE acl.grantee
    WHEN 0 THEN 'PUBLIC'
    ELSE grantee_role.rolname
  END AS grantee,
  da.defaclobjtype AS object_type,
  acl.privilege_type,
  acl.is_grantable
FROM pg_default_acl da
JOIN pg_roles owner_role ON owner_role.oid = da.defaclrole
LEFT JOIN pg_namespace n ON n.oid = da.defaclnamespace
CROSS JOIN LATERAL aclexplode(da.defaclacl) AS acl
LEFT JOIN pg_roles grantee_role ON grantee_role.oid = acl.grantee
WHERE da.defaclnamespace = 0
   OR da.defaclnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
ORDER BY object_creator, object_type, grantee, privilege_type;

ROLLBACK;
