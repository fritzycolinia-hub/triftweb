import os

import pymysql
from flask import current_app


def get_connection():
    return pymysql.connect(
        host=current_app.config.get("MYSQL_HOST", os.getenv("MYSQL_HOST", "localhost")),
        user=current_app.config.get("MYSQL_USER", os.getenv("MYSQL_USER", "root")),
        password=current_app.config.get("MYSQL_PASSWORD", os.getenv("MYSQL_PASSWORD", "")),
        database=current_app.config.get("MYSQL_DB", os.getenv("MYSQL_DB", "thrifshop")),
        cursorclass=pymysql.cursors.DictCursor,
    )
