"""Use the local Bridge STARTTLS endpoint with protonmail-mcp 0.4.0."""
import os
import subprocess
import socket
import time
from types import SimpleNamespace

import aiosmtplib
from protonmail_mcp import smtp_client
from protonmail_mcp.server import main


def bridge_smtp(*, hostname, port, use_tls, tls_context):
    if (hostname, port) != ("127.0.0.1", 1025):
        raise ValueError("Expected the local Bridge SMTP endpoint")
    tls_context.check_hostname = True
    return aiosmtplib.SMTP(hostname=hostname, port=port, start_tls=True,
                           use_tls=False, tls_context=tls_context)


if __name__ == "__main__":
    os.chdir("/")
    for field in ("username", "password"):
        value = subprocess.check_output(
            ["/usr/bin/secret-tool", "lookup", "application", "t3-protonmail-mcp", "field", field],
            text=True,
        ).rstrip("\n")
        if not value:
            raise RuntimeError("Unlock the Bridge credentials in the desktop keyring")
        os.environ["PROTONMAIL_" + field.upper()] = value
    # Share one local Bridge process across T3 sessions.
    for attempt in range(40):
        try:
            with socket.create_connection(("127.0.0.1", 1143), timeout=1):
                break
        except ConnectionRefusedError:
            if attempt == 0:
                subprocess.run(
                    ["/usr/bin/systemd-run", "--user", "--collect",
                     "--unit=t3-protonmail-bridge", "/usr/bin/protonmail-bridge",
                     "--noninteractive"], stdout=subprocess.DEVNULL,
                )
            time.sleep(0.25)
    else:
        raise RuntimeError("Proton Mail Bridge is unavailable")
    smtp_client.aiosmtplib = SimpleNamespace(SMTP=bridge_smtp)
    main()
