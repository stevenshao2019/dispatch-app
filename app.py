#!/usr/bin/env python3
from flask import Flask, request, jsonify, render_template
import sqlite3
import os
from datetime import datetime

app = Flask(__name__)
DB_PATH = os.path.join(os.path.dirname(__file__), "dispatch.db")


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


def init_db():
    with get_db() as db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS orders (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                title       TEXT NOT NULL,
                assignee    TEXT NOT NULL DEFAULT '',
                description TEXT NOT NULL DEFAULT '',
                priority    TEXT NOT NULL DEFAULT 'medium',
                status      TEXT NOT NULL DEFAULT 'pending',
                created_at  TEXT NOT NULL,
                updated_at  TEXT NOT NULL
            );
        """)


@app.route("/")
def index():
    return render_template("index.html")


# --- API ---

@app.route("/api/orders", methods=["GET"])
def list_orders():
    status = request.args.get("status", "")
    with get_db() as db:
        if status:
            rows = db.execute(
                "SELECT * FROM orders WHERE status=? ORDER BY id DESC", (status,)
            ).fetchall()
        else:
            rows = db.execute(
                "SELECT * FROM orders ORDER BY id DESC"
            ).fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/orders", methods=["POST"])
def create_order():
    data = request.get_json()
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_db() as db:
        cur = db.execute(
            "INSERT INTO orders (title, assignee, description, priority, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?)",
            (
                data.get("title", ""),
                data.get("assignee", ""),
                data.get("description", ""),
                data.get("priority", "medium"),
                "pending",
                now,
                now,
            ),
        )
        db.commit()
        row = db.execute("SELECT * FROM orders WHERE id=?", (cur.lastrowid,)).fetchone()
    return jsonify(dict(row)), 201


@app.route("/api/orders/<int:oid>", methods=["PUT"])
def update_order(oid):
    data = request.get_json()
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_db() as db:
        row = db.execute("SELECT * FROM orders WHERE id=?", (oid,)).fetchone()
        if not row:
            return jsonify({"error": "not found"}), 404
        db.execute(
            "UPDATE orders SET title=?, assignee=?, description=?, priority=?, status=?, updated_at=? WHERE id=?",
            (
                data.get("title", row["title"]),
                data.get("assignee", row["assignee"]),
                data.get("description", row["description"]),
                data.get("priority", row["priority"]),
                data.get("status", row["status"]),
                now,
                oid,
            ),
        )
        db.commit()
        row = db.execute("SELECT * FROM orders WHERE id=?", (oid,)).fetchone()
    return jsonify(dict(row))


@app.route("/api/orders/<int:oid>", methods=["DELETE"])
def delete_order(oid):
    with get_db() as db:
        db.execute("DELETE FROM orders WHERE id=?", (oid,))
        db.commit()
    return "", 204


if __name__ == "__main__":
    init_db()
    app.run(host="0.0.0.0", port=5201, debug=False)
