import os

import pyodbc


def get_connection():
    connection_string = os.getenv("NVIP_SQL_CONNECTION_STRING")
    if not connection_string:
        raise RuntimeError("NVIP_SQL_CONNECTION_STRING is not configured.")

    try:
        return pyodbc.connect(connection_string, timeout=5)
    except pyodbc.Error as exc:
        raise RuntimeError("Could not connect to the database.") from exc