import os


def get_connection():
    connection_string = os.getenv("NVIP_SQL_CONNECTION_STRING")
    if not connection_string:
        raise RuntimeError("NVIP_SQL_CONNECTION_STRING is not configured.")

    try:
        import pyodbc

        return pyodbc.connect(connection_string, timeout=5)
    except ImportError as exc:
        raise RuntimeError("pyodbc is required for database connectivity.") from exc
    except pyodbc.Error as exc:
        raise RuntimeError("Could not connect to the database.") from exc


def is_integrity_error(error):
    """Return whether an exception is a pyodbc integrity error, if available."""
    try:
        import pyodbc
    except ImportError:
        return False
    return isinstance(error, pyodbc.IntegrityError)
