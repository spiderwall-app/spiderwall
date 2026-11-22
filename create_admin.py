import base64
import hashlib
import json
import secrets
import subprocess

compose = [
    "docker", "compose",
    "-f", "docker-compose.yml",
    "-f", "docker-compose.demo.yml",
]

config = json.loads(
    subprocess.check_output(
        [*compose, "config", "--format", "json"],
        text=True,
    )
)
database = config["services"]["proxy"]["environment"]["DB_NAME"]

email = f"admin+{secrets.token_hex(4)}@spiderwall.test"
password = secrets.token_urlsafe(24)
salt = secrets.token_urlsafe(16)
iterations = 1_200_000
digest = hashlib.pbkdf2_hmac(
    "sha256", password.encode(), salt.encode(), iterations
)
password_hash = (
    f"pbkdf2_sha256${iterations}${salt}$"
    f"{base64.b64encode(digest).decode()}"
)

sql = """
INSERT INTO users (
    email, name, last_name, password, role, is_active,
    is_superuser, is_verified, two_factor_enabled, created_at
)
VALUES (
    :'email', 'Spiderwall', 'Administrator', :'password_hash',
    'ADMIN', true, true, true, false, now()
);
"""

subprocess.run(
    [
        *compose, "exec", "-T", "postgres",
        "psql", "-U", "postgres", "-d", database,
        "-v", "ON_ERROR_STOP=1",
        "-v", f"email={email}",
        "-v", f"password_hash={password_hash}",
    ],
    input=sql,
    text=True,
    check=True,
)

print(f"Dashboard email: {email}")
print(f"Dashboard password: {password}")