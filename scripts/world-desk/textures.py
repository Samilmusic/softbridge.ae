# The pictures of the live 3D Earth. python textures.py <unpacked three-globe package> <repository>   (see README.md)
import sys
from pathlib import Path

from PIL import Image

package, out = Path(sys.argv[1]) / "example", Path(sys.argv[2]) / "src/assets/desk"


def save(picture, name, width, quality):
    picture.resize((width, width // 2), Image.LANCZOS).save(out / f"{name}.webp", quality=quality, method=6)


earth = Image.open(package / "img/earth-blue-marble.jpg").convert("RGB")
save(earth, "map", 4096, 72)
save(earth, "map-m", 3072, 72)
save(Image.open(package / "clouds/clouds.png").convert("RGBA").getchannel("A"), "clouds", 3072, 62)
save(Image.open(package / "img/earth-water.png").convert("L"), "water", 2048, 60)
