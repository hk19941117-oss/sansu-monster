"""ドット絵を作り直す。使い方: cd art && python3 build.py （Pillow と numpy が必要）
A・B案の描き方も mon.py に残してある。アプリで使うのは C案（48×48マス）。"""
from PIL import Image
from mon import F, egg

for sp in F:
    F[sp]("C").save(f"../src/assets/monsters/{sp}_baby.png")
    egg(sp, "C").save(f"../src/assets/monsters/{sp}_egg.png")
F["hidamo"]("C").resize((192, 192), Image.NEAREST).save("../public/icon.png")
