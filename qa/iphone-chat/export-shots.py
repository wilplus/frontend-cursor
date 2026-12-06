from pathlib import Path
import json
import os
import shutil

root = Path(os.environ["RUNNER_TEMP"])
attachments = root / "attachments"
dest = root / "navigation"
titles = ("Chat list", "Native keyboard and draft", "Conversation after dismissal")
manifest = json.loads((attachments / "manifest.json").read_text())

def collect(value):
    if isinstance(value, list):
        for item in value:
            collect(item)
    elif isinstance(value, dict):
        file_name = value.get("exportedFileName")
        if file_name:
            name = value.get("suggestedHumanReadableName", "") + " " + str(file_name)
            src = attachments / str(file_name)
            for title in titles:
                if title.lower() in name.lower() and src.is_file():
                    shutil.copyfile(src, dest / (title + ".png"))
        else:
            for item in value.values():
                collect(item)

collect(manifest)
missing = [title for title in titles if not (dest / (title + ".png")).is_file()]
if missing:
    raise RuntimeError("Missing simulator captures " + str(missing) + "; exported files " +
                       str(sorted(p.name for p in attachments.iterdir())[:25]))
