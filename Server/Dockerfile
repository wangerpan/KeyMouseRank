FROM python:3.12-slim

RUN useradd --create-home --uid 10001 kmr && mkdir -p /data && chown kmr:kmr /data

WORKDIR /app
COPY server.py pair_games.py /app/

USER kmr
VOLUME ["/data"]
EXPOSE 8765

CMD ["python3", "server.py", "--host", "0.0.0.0", "--port", "8765", "--db", "/data/leaderboard.sqlite3"]
