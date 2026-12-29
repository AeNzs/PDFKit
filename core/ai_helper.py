"""Global Google AI Studio (Gemini Interactions API) helper & persisted AI model settings."""

from __future__ import annotations

import json
import os
import re
import time
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

from core.updater import _build_ssl_context

AI_SETTINGS_FILENAME = "ai_settings.json"
DEFAULT_AI_MODEL = "gemini-3.5-flash-lite"
GEMINI_INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1/interactions"
GEMINI_MODELS_URL = "https://generativelanguage.googleapis.com/v1beta/models?pageSize=200"

AVAILABLE_MODELS: List[Dict[str, str]] = [
    {
        "id": "gemini-3.5-flash-lite",
        "label": "Gemini 3.5 Flash-Lite",
        "description": "Fastest & lowest cost for batch formatting",
    },
    {
        "id": "gemini-4-hydrogen",
        "label": "Gemini 4 Hydrogen",
        "description": "Balanced speed & bilingual accuracy",
    },
    {
        "id": "gemini-4-argon",
        "label": "Gemini 4 Argon",
        "description": "High reasoning accuracy for complex specs",
    },
    {
        "id": "gemini-4-neon",
        "label": "Gemini 4 Neon",
        "description": "Frontier intelligence for difficult layouts",
    },
    {
        "id": "gemma-4-31b-it",
        "label": "Gemma 4 31B",
        "description": "Open-weight Gemma 4 instruction model",
    },
]

DEFAULT_CONTRACT_AI_PROMPT = """Tolong rapikan file Excel yang saya lampirkan dengan aturan berikut:

1. Struktur Kolom Output (Sheet utama: `Hasil_Rekap_Bersih`):
   Ubah kolom dari `Hasil_Ekstrak` menjadi 9 kolom berurutan:
   `Kode Kategori` | `No Kerja` | `Nama Barang Mandarin` | `Nama English` | `Spek Mandarin` | `Spek English` | `Unit Mandarin` | `Unit English` | `PT`

2. Aturan Pembersihan & Pemisahan Data:
   - Kode Kategori: Kelompokkan setiap barang ke SATU kode singkatan 3 huruf yang paling tepat sesuai tabel pengelompokan di bawah. Jika tidak termasuk kategori khusus lainnya, gunakan `BJA` (备品备件).
   - Nama Barang: Pisahkan teks Mandarin ke `Nama Barang Mandarin`, dan seluruh teks non-Mandarin (Inggris/Indonesia) ke `Nama English`. Jika hanya satu bahasa, lengkapi terjemahan pasangannya secara akurat.
   - Spek Barang:
     * HAPUS semua nama merek/brand/produsen (baik dalam huruf Mandarin maupun Latin, beserta label seperti "品牌:", "Brand:", "Merek:"). Pertahankan nomor model, ukuran, daya, voltase, material, warna, standar (SNI/IP), dan kelengkapan.
     * Pisahkan ke `Spek Mandarin` dan `Spek English`. Jika spesifikasi awalnya hanya satu bahasa, lengkapi terjemahannya di kolom pasangan secara akurat dan sejajar.
   - Satuan (Unit): Pisahkan ke `Unit Mandarin` dan `Unit English` (contoh: `套/set` -> `套` | `set`, `具EA` -> `具` | `EA`, `PCS` -> `个` | `PCS`, `辆` atau `台` -> `辆`/`台` | `unit`).
   - PT: Ambil dari kolom `PT Pemilik` tanpa diubah.

3. Tabel Pengelompokan 17 Kategori (`Kode` | `Jenis` | `Cakupan Barang`):
   - `BJA` | 备品备件 | 不是其他类，就是备件/包括：螺栓螺丝、电动机、三角带、减速机、轴流风机、破布、输送带、轴承、电动葫芦、驱动装置、吊钩滑轮、缓冲器、制动器、设备的小部件等，托辊，水晶头，滤芯
   - `DQA` | 电器 | 包括：接触器、继电器、断路器、模块、开关按钮、配电柜/箱、电源、仪表仪器、变送器、灯具、高低压套管、控制器、电容、铜排端子、电缆桥架、软启动器、传感器、冷缩接头终端、绝缘手套/靴等，行程开关，指示灯，工业插头
   - `GJA` | 工具 | 包括：扳手尺类、钻头钳类、割具刀具、板牙锉刀、千斤顶、电锤/钻、手拉葫芦、电镐、卸扣吊带、铁锤铁锹、磨光切割机、百分表、千分尺等，框式水平仪
   - `HQA` | 后勤 | 包括：空调、药品、锅碗瓢盆、厨房用具、菜蔬肉类、小卖部物品、烟花爆竹、扫把畚斗、拖把纸篓、垃圾袋、电水壶等
   - `BGA` | 办公 | 包括：办公桌椅、笔、文件夹/架、电脑、打印机、打印纸、订书机、订书针、回形针、长尾夹、墨盒硒鼓、记录本等
   - `LBA` | 劳保 | 包括：工作服、劳保鞋、安全帽、雨鞋雨衣、口罩手套、防尘面具、耐酸防腐服、救生衣/圈等
   - `HYA` | 化验类 | 包括：表样试剂、药品器具、水处理用品、标准筛具、坩埚硅胶、试纸烧杯、样勺等
   - `ZXA` | 装修 | 包括：地板砖、大理石、花岗岩、铝合金窗户、天花板
   - `XCA` | 钢材类 | 包括：钢板、槽钢、角铁、H型钢、工字钢、扁铁、无缝/有缝/螺旋管、不锈钢板/管、镀锌管、圆钢、螺纹钢、盘圆、钢卷钢带等
   - `NCA` | 耐材类 | 包括：浇注料、镁碳砖、镁钙砖、电极糊、修补料、耐火砖、石棉布/绳、石英砂、铁钩料、水口砖、树脂等
   - `CLA` | 车辆 | 车辆，机具
   - `MFA` | 密封件类 | 包括：O型圈、骨架油封、四氟垫、组合垫圈、石棉板、橡胶板、各种密封圈等
   - `YPA` | 机械油类 | 包括：润滑油、齿轮油、液压油、机油
   - `QTA` | 气体类 | 包括：氧气乙炔、氩气氮气、二氧化碳等
   - `TJA` | 土建类 | 包括：水泥、沙子、石子、胶合板、木方
   - `SNA` | 水管类 | 包括：PPR管件、PVC管件、PE管件、镀锌弯头/直接/活接、水龙头、沐浴配件
   - `BLA` | 泵类 | 包括：潜水泵、污水泵、离心泵、螺杆泵、液压泵、自吸泵"""

_JSON_OUTPUT_CONTRACT = """Output Contract (Strict JSON):
Return ONLY valid JSON matching the provided schema containing an `items` array.
Each object in `items` MUST preserve the exact `idx` integer from the input item and contain:
- `idx` (integer)
- `kategori_kode` (`Kode Kategori`, 3-letter uppercase category code such as `BJA`, `DQA`, `GJA`, etc., string)
- `nama_cn` (`Nama Barang Mandarin`, string)
- `nama_en` (`Nama English`, string)
- `spek_cn` (`Spek Mandarin`, string, brand/manufacturer removed)
- `spek_en` (`Spek English`, string, brand/manufacturer removed)
- `unit_cn` (`Unit Mandarin`, string)
- `unit_en` (`Unit English`, string)
Keep measurements, model numbers, tolerances, materials, and quantities exact and never invent specs."""


def build_effective_ai_prompt(custom_prompt: Optional[str] = None) -> str:
    """Combine user custom prompt (or default 17-category prompt) with the strict JSON output contract."""
    base = str(custom_prompt or "").strip() or DEFAULT_CONTRACT_AI_PROMPT
    if "Output Contract (Strict JSON):" in base:
        return base
    return f"{base}\n\n{_JSON_OUTPUT_CONTRACT}"


CONTRACT_AI_FORMATTING_PROMPT = build_effective_ai_prompt("")


def get_ai_settings_path() -> Path:
    base = os.environ.get("APPDATA") or os.path.expanduser("~")
    cfg_dir = Path(base) / "PDF整理工具"
    cfg_dir.mkdir(parents=True, exist_ok=True)
    return cfg_dir / AI_SETTINGS_FILENAME


def _mask_api_key(key: str) -> str:
    cleaned = (key or "").strip()
    if not cleaned:
        return ""
    if len(cleaned) <= 8:
        return "*" * len(cleaned)
    return f"{cleaned[:4]}...{cleaned[-4:]}"


def _default_usage() -> Dict[str, Any]:
    return {
        "date": datetime.now().strftime("%Y-%m-%d"),
        "requests": 0,
        "input_tokens": 0,
        "output_tokens": 0,
        "total_tokens": 0,
        "last_rate_limit": "",
    }


def _normalize_usage(raw_usage: Any) -> Dict[str, Any]:
    today = datetime.now().strftime("%Y-%m-%d")
    base = _default_usage()
    if not isinstance(raw_usage, dict) or str(raw_usage.get("date") or "") != today:
        return base
    return {
        "date": today,
        "requests": int(raw_usage.get("requests") or 0),
        "input_tokens": int(raw_usage.get("input_tokens") or 0),
        "output_tokens": int(raw_usage.get("output_tokens") or 0),
        "total_tokens": int(raw_usage.get("total_tokens") or 0),
        "last_rate_limit": str(raw_usage.get("last_rate_limit") or ""),
    }


def _read_raw_ai_file() -> Dict[str, Any]:
    path = get_ai_settings_path()
    if not path.exists():
        return {}
    try:
        with path.open("r", encoding="utf-8") as fh:
            data = json.load(fh)
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _write_raw_ai_file(payload: Dict[str, Any]) -> None:
    path = get_ai_settings_path()
    with path.open("w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=2)


def load_ai_settings(include_secret: bool = False) -> Dict[str, Any]:
    """Load persisted AI settings, cached model list, and today's usage from AppData."""
    data = _read_raw_ai_file()
    api_key = str(data.get("api_key") or "").strip()
    model = str(data.get("model") or "").strip() or DEFAULT_AI_MODEL
    raw_cached = data.get("cached_models")
    cached_models = (
        [m for m in raw_cached if isinstance(m, dict) and m.get("id")]
        if isinstance(raw_cached, list)
        else []
    )
    models_refreshed_at = str(data.get("models_refreshed_at") or "")
    custom_prompt = str(data.get("custom_prompt") or "").strip()
    usage = _normalize_usage(data.get("usage"))

    return {
        "api_key": api_key if include_secret else "",
        "api_key_masked": _mask_api_key(api_key),
        "has_api_key": bool(api_key),
        "model": model,
        "available_models": cached_models if cached_models else AVAILABLE_MODELS,
        "models_refreshed_at": models_refreshed_at,
        "custom_prompt": custom_prompt,
        "has_custom_prompt": bool(custom_prompt),
        "default_prompt": DEFAULT_CONTRACT_AI_PROMPT,
        "usage": usage,
    }


def save_ai_settings(
    api_key: Optional[str] = None,
    model: Optional[str] = None,
    custom_prompt: Optional[str] = None,
) -> Dict[str, Any]:
    """Persist API key, selected Gemini model, and optional custom prompt to AppData."""
    data = _read_raw_ai_file()
    current_key = str(data.get("api_key") or "").strip()
    current_model = str(data.get("model") or "").strip() or DEFAULT_AI_MODEL

    next_key = current_key if api_key is None else str(api_key).strip()
    next_model = str(model or current_model or DEFAULT_AI_MODEL).strip() or DEFAULT_AI_MODEL

    data["api_key"] = next_key
    data["model"] = next_model
    if custom_prompt is not None:
        cleaned_prompt = str(custom_prompt).strip()
        if cleaned_prompt == DEFAULT_CONTRACT_AI_PROMPT.strip():
            cleaned_prompt = ""
        data["custom_prompt"] = cleaned_prompt
    _write_raw_ai_file(data)
    return load_ai_settings(include_secret=False)


def import_custom_prompt_txt(file_path: str) -> str:
    """Read a UTF-8/GB18030 `.txt` prompt file safely (max 200 KB)."""
    path = Path(str(file_path or "").strip())
    if not path.is_file():
        raise FileNotFoundError(f"Prompt file not found: {file_path}")
    size = path.stat().st_size
    if size > 200 * 1024:
        raise ValueError("Prompt .txt file is too large (max 200 KB).")
    raw_bytes = path.read_bytes()
    text = ""
    for enc in ("utf-8-sig", "utf-8", "gb18030", "cp1252"):
        try:
            text = raw_bytes.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    else:
        text = raw_bytes.decode("utf-8", errors="replace")
    cleaned = text.replace("\r\n", "\n").replace("\r", "\n").strip()
    if not cleaned:
        raise ValueError("The selected .txt file is empty.")
    return cleaned


def export_default_prompt_txt(output_path: str) -> str:
    """Write the built-in default AI formatting prompt (including 17 categories) to a `.txt` file."""
    target = Path(str(output_path or "").strip())
    if not str(target):
        raise ValueError("Output path is required.")
    if target.suffix.lower() != ".txt":
        target = target.with_suffix(".txt")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(DEFAULT_CONTRACT_AI_PROMPT.strip() + "\n", encoding="utf-8")
    return str(target)


def _record_usage(data: Dict[str, Any], rate_limited: bool = False) -> None:
    """Increment today's request and token counters from Gemini response usage metadata."""
    try:
        raw = _read_raw_ai_file()
        usage = _normalize_usage(raw.get("usage"))
        usage["requests"] += 1

        u_obj = data.get("usage") if isinstance(data, dict) else None
        if isinstance(u_obj, dict):
            in_tok = int(
                u_obj.get("total_input_tokens")
                or u_obj.get("input_tokens")
                or u_obj.get("prompt_token_count")
                or 0
            )
            out_tok = int(
                u_obj.get("total_output_tokens")
                or u_obj.get("output_tokens")
                or u_obj.get("candidates_token_count")
                or 0
            )
            tot_tok = int(
                u_obj.get("total_tokens")
                or u_obj.get("total_token_count")
                or (in_tok + out_tok)
            )
            usage["input_tokens"] += in_tok
            usage["output_tokens"] += out_tok
            usage["total_tokens"] += tot_tok

        if rate_limited:
            usage["last_rate_limit"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        raw["usage"] = usage
        _write_raw_ai_file(raw)
    except Exception:
        pass


def _extract_interaction_text(data: Dict[str, Any]) -> str:
    """Extract generated text from Gemini Interactions REST JSON response (`steps` or `outputs`)."""
    texts: List[str] = []
    steps = data.get("steps")
    if isinstance(steps, list):
        for step in steps:
            if not isinstance(step, dict):
                continue
            if step.get("type") == "model_output":
                content = step.get("content")
                if isinstance(content, list):
                    for part in content:
                        if isinstance(part, dict) and isinstance(part.get("text"), str):
                            texts.append(part["text"])
                elif isinstance(step.get("text"), str):
                    texts.append(step["text"])

    if not texts:
        outputs = data.get("outputs")
        if isinstance(outputs, list):
            for out in outputs:
                if isinstance(out, dict):
                    if isinstance(out.get("text"), str):
                        texts.append(out["text"])
                    elif isinstance(out.get("content"), list):
                        for part in out["content"]:
                            if isinstance(part, dict) and isinstance(part.get("text"), str):
                                texts.append(part["text"])

    if not texts and isinstance(data.get("output_text"), str):
        texts.append(data["output_text"])

    return "\n".join(t for t in texts if t).strip()


_RETRYABLE_HTTP_CODES = {429, 500, 502, 503, 504}
_DEFAULT_RETRY_DELAYS: Tuple[float, ...] = (2.0, 5.0, 10.0)


def _resolve_retry_delay(
    attempt: int,
    retry_delays: Tuple[float, ...],
    retry_after_header: Optional[str] = None,
) -> float:
    if retry_after_header:
        try:
            parsed = float(str(retry_after_header).strip())
            if parsed > 0:
                return max(1.0, min(30.0, parsed))
        except (TypeError, ValueError):
            pass
    if not retry_delays:
        return 2.0
    return retry_delays[min(attempt, len(retry_delays) - 1)]


def _parse_http_error(exc: urllib.error.HTTPError) -> str:
    raw = ""
    try:
        raw = exc.read().decode("utf-8", errors="replace")
        payload = json.loads(raw)
        if isinstance(payload, dict):
            err = payload.get("error")
            if isinstance(err, dict):
                msg = str(err.get("message") or "").strip()
                status = str(err.get("status") or "").strip()
                if msg:
                    return f"HTTP {exc.code} ({status or 'API Error'}): {msg}"
    except Exception:
        pass
    detail = raw[:240].strip() if raw else str(exc.reason)
    return f"HTTP {exc.code}: {detail}"


def _call_gemini_interactions(
    api_key: str,
    model: str,
    input_text: str,
    system_instruction: Optional[str] = None,
    response_schema: Optional[Dict[str, Any]] = None,
    timeout: int = 90,
    max_retries: int = 3,
    retry_delays: Tuple[float, ...] = _DEFAULT_RETRY_DELAYS,
    log: Optional[Callable[[str], None]] = None,
) -> str:
    clean_key = (api_key or "").strip()
    clean_model = (model or DEFAULT_AI_MODEL).strip()
    if not clean_key:
        raise ValueError("Google AI Studio API Key is not configured.")

    body: Dict[str, Any] = {
        "model": clean_model,
        "store": False,
        "input": input_text,
    }
    if system_instruction:
        body["system_instruction"] = system_instruction
    if response_schema:
        body["response_format"] = {
            "type": "text",
            "mime_type": "application/json",
            "schema": response_schema,
        }

    encoded_body = json.dumps(body, ensure_ascii=False).encode("utf-8")
    ssl_ctx = _build_ssl_context()
    retries = max(0, int(max_retries))
    raw = ""

    for attempt in range(retries + 1):
        req = urllib.request.Request(
            GEMINI_INTERACTIONS_URL,
            data=encoded_body,
            method="POST",
            headers={
                "Content-Type": "application/json",
                "x-goog-api-key": clean_key,
                "User-Agent": "Waresuite/1.2.7",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout, context=ssl_ctx) as resp:
                raw = resp.read().decode("utf-8", errors="replace")
            break
        except urllib.error.HTTPError as exc:
            if exc.code == 429:
                _record_usage({}, rate_limited=True)
            if exc.code in _RETRYABLE_HTTP_CODES and attempt < retries:
                retry_after = exc.headers.get("Retry-After") if exc.headers else None
                delay = _resolve_retry_delay(attempt, retry_delays, retry_after)
                if log:
                    log(
                        f"[AI Retry {attempt + 1}/{retries}] HTTP {exc.code} ({clean_model}) "
                        f"- mencoba lagi dalam {delay:.0f} detik..."
                    )
                time.sleep(delay)
                continue
            raise RuntimeError(_parse_http_error(exc)) from exc
        except (urllib.error.URLError, TimeoutError) as exc:
            if attempt < retries:
                delay = _resolve_retry_delay(attempt, retry_delays)
                if log:
                    log(
                        f"[AI Retry {attempt + 1}/{retries}] Gangguan koneksi/timeout ({clean_model}) "
                        f"- mencoba lagi dalam {delay:.0f} detik..."
                    )
                time.sleep(delay)
                continue
            reason = getattr(exc, "reason", exc)
            raise RuntimeError(f"Network error contacting Google AI Studio: {reason}") from exc

    data = json.loads(raw)
    _record_usage(data, rate_limited=False)
    text = _extract_interaction_text(data)
    if not text:
        raise RuntimeError("Empty response received from Gemini API.")
    return text


_EXCLUDED_MODEL_KEYWORDS = (
    "embedding",
    "tts",
    "imagen",
    "veo",
    "lyria",
    "aqa",
    "omni",
    "genie",
    "transcribe",
    "-image",
    "decision",
    "robotics",
    "computer-use",
    "deep-research",
)


def _format_ctx_limit(limit: Any) -> str:
    try:
        n = int(limit or 0)
    except (TypeError, ValueError):
        return ""
    if n >= 1_000_000:
        return f"{n // 1_000_000}M ctx"
    if n >= 1_000:
        return f"{n // 1_000}k ctx"
    return ""


def _model_sort_key(item: Dict[str, str]) -> Any:
    mid = item.get("id", "").lower()
    nums = [int(x) for x in re.findall(r"\d+", mid)]
    ver_score = (nums[0] * 100 + (nums[1] if len(nums) > 1 else 0)) if nums else 0
    priority = 0
    if "flash-lite" in mid:
        priority = 4
    elif "hydrogen" in mid:
        priority = 3
    elif "flash" in mid or "argon" in mid:
        priority = 2
    elif "neon" in mid or "carbon" in mid or "pro" in mid:
        priority = 1
    return (-ver_score, -priority, mid)


def refresh_ai_models(api_key: Optional[str] = None) -> Dict[str, Any]:
    """Fetch live text-capable Gemini/Gemma models from Google AI Studio and cache them."""
    stored = load_ai_settings(include_secret=True)
    use_key = (api_key or "").strip() or stored["api_key"]
    if not use_key:
        raise ValueError("Please enter your Google AI Studio API Key first.")

    req = urllib.request.Request(
        GEMINI_MODELS_URL,
        method="GET",
        headers={
            "x-goog-api-key": use_key,
            "User-Agent": "Waresuite/1.2.7",
        },
    )
    ssl_ctx = _build_ssl_context()
    try:
        with urllib.request.urlopen(req, timeout=25, context=ssl_ctx) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as exc:
        raise RuntimeError(_parse_http_error(exc)) from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Network error contacting Google AI Studio: {exc.reason}") from exc

    data = json.loads(raw)
    raw_models = data.get("models")
    if not isinstance(raw_models, list):
        raw_models = []

    parsed: List[Dict[str, str]] = []
    seen_ids = set()
    for m in raw_models:
        if not isinstance(m, dict):
            continue
        raw_name = str(m.get("name") or "").strip()
        model_id = raw_name.removeprefix("models/").strip()
        if not model_id or model_id in seen_ids:
            continue
        id_low = model_id.lower()
        if not (id_low.startswith("gemini-") or id_low.startswith("gemma-")):
            continue
        if any(bad in id_low for bad in _EXCLUDED_MODEL_KEYWORDS):
            continue

        methods = m.get("supportedGenerationMethods")
        if isinstance(methods, list) and len(methods) > 0:
            methods_l = {str(x).strip() for x in methods}
            if not ({"generateContent", "createInteraction"} & methods_l):
                continue

        seen_ids.add(model_id)
        label = str(m.get("displayName") or "").strip() or model_id
        desc = re.sub(r"\s+", " ", str(m.get("description") or "").strip())
        ctx_hint = _format_ctx_limit(m.get("inputTokenLimit"))
        if desc and len(desc) > 90:
            desc = desc[:87].rstrip() + "..."
        if not desc:
            desc = ctx_hint or "Gemini API model"
        elif ctx_hint and ctx_hint not in desc:
            desc = f"{ctx_hint} · {desc}"

        parsed.append({"id": model_id, "label": label, "description": desc})

    parsed.sort(key=_model_sort_key)
    final_models = parsed if parsed else list(AVAILABLE_MODELS)

    raw_cfg = _read_raw_ai_file()
    raw_cfg["cached_models"] = final_models
    raw_cfg["models_refreshed_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    _write_raw_ai_file(raw_cfg)

    out = load_ai_settings(include_secret=False)
    out["fetched_count"] = len(final_models)
    return out


def test_ai_connection(api_key: Optional[str] = None, model: Optional[str] = None) -> Dict[str, Any]:
    """Validate API key and model against Gemini Interactions API."""
    stored = load_ai_settings(include_secret=True)
    use_key = (api_key or "").strip() or stored["api_key"]
    use_model = (model or "").strip() or stored["model"] or DEFAULT_AI_MODEL
    if not use_key:
        raise ValueError("Please enter your Google AI Studio API Key first.")

    reply = _call_gemini_interactions(
        api_key=use_key,
        model=use_model,
        input_text="Reply with OK only.",
        timeout=25,
        max_retries=1,
        retry_delays=(2.0,),
    )
    return {
        "ok": True,
        "model": use_model,
        "reply": reply[:60],
    }


_BATCH_RESPONSE_SCHEMA: Dict[str, Any] = {
    "type": "object",
    "properties": {
        "items": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "idx": {"type": "integer"},
                    "kategori_kode": {"type": "string"},
                    "nama_cn": {"type": "string"},
                    "nama_en": {"type": "string"},
                    "spek_cn": {"type": "string"},
                    "spek_en": {"type": "string"},
                    "unit_cn": {"type": "string"},
                    "unit_en": {"type": "string"},
                },
                "required": [
                    "idx",
                    "kategori_kode",
                    "nama_cn",
                    "nama_en",
                    "spek_cn",
                    "spek_en",
                    "unit_cn",
                    "unit_en",
                ],
            },
        }
    },
    "required": ["items"],
}


def _strip_json_fences(raw_text: str) -> str:
    txt = (raw_text or "").strip()
    m = re.match(r"^```(?:json)?\s*\n?(.*?)\n?```\s*$", txt, flags=re.DOTALL | re.IGNORECASE)
    if m:
        return m.group(1).strip()
    return txt


def format_batch_with_gemini(
    items: List[Dict[str, Any]],
    api_key: str,
    model: str,
    log: Optional[Callable[[str], None]] = None,
    max_retries: int = 3,
    custom_prompt: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Send a batch of item rows (`idx`, `nama_barang`, `spek_barang`, `satuan`) to Gemini Interactions API."""
    if not items:
        return []

    payload_text = json.dumps({"items": items}, ensure_ascii=False)
    system_prompt = build_effective_ai_prompt(custom_prompt)
    raw_reply = _call_gemini_interactions(
        api_key=api_key,
        model=model,
        input_text=f"Process these contract/PO rows:\n{payload_text}",
        system_instruction=system_prompt,
        response_schema=_BATCH_RESPONSE_SCHEMA,
        timeout=150,
        max_retries=max_retries,
        log=log,
    )
    cleaned_json = _strip_json_fences(raw_reply)
    parsed = json.loads(cleaned_json)
    if isinstance(parsed, dict) and isinstance(parsed.get("items"), list):
        return [x for x in parsed["items"] if isinstance(x, dict)]
    if isinstance(parsed, list):
        return [x for x in parsed if isinstance(x, dict)]
    raise RuntimeError("Unexpected JSON structure returned by Gemini API.")
