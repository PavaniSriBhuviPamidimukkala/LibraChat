from fastapi import FastAPI

app = FastAPI(title="LibraChat Backend")


@app.get("/")
async def root() -> dict[str, str]:
    return {"message": "LibraChat Backend Running"}
