"""Generate the Onio Node S1 ESP32 breakout: EasyEDA JSON, preview, and Gerbers."""

from __future__ import annotations

import json
import math
import zipfile
from pathlib import Path

OUT = Path(__file__).resolve().parent
OX, OY = 4000.0, 3000.0
BOARD_W, BOARD_H = 90.0, 80.0

# EasyEDA PCB stores 10 mil units. 1 unit = 0.254 mm.
HEADER_HOLE = 3.94  # 1.00 mm
HEADER_PAD = 7.09  # 1.80 mm
RES_HOLE = 3.15  # 0.80 mm
RES_PAD = 6.30  # 1.60 mm
TERM_HOLE = 5.12  # 1.30 mm
TERM_PAD = 9.45  # 2.40 mm
MOUNT_HOLE = 12.60  # 3.20 mm
VIA_DIA = 3.15  # 0.80 mm
VIA_HOLE = 1.57  # 0.40 mm

ESP_L = 34.0
ESP_R = 59.4
ESP_USB_Y = 57.0
HDR_Y = 11.0

# 5x7 stroke font. Each glyph is a list of polylines in a 5x7 cell.
FONT = {
    " ": [],
    "-": [[(0.6, 3.2), (4.2, 3.2)]],
    "+": [[(2.4, 1.2), (2.4, 5.2)], [(0.6, 3.2), (4.2, 3.2)]],
    ".": [[(2.1, 6.2), (2.6, 6.2)]],
    "/": [[(0.6, 6.4), (4.2, 0.6)]],
    "0": [[(1.0, 0.6), (3.8, 0.6), (4.4, 1.4), (4.4, 5.6), (3.8, 6.4), (1.0, 6.4), (0.4, 5.6), (0.4, 1.4), (1.0, 0.6)]],
    "1": [[(1.4, 1.6), (2.6, 0.6), (2.6, 6.4)], [(1.2, 6.4), (4.0, 6.4)]],
    "2": [[(0.5, 1.6), (1.2, 0.6), (3.6, 0.6), (4.4, 1.6), (4.4, 2.6), (0.5, 6.4), (4.4, 6.4)]],
    "3": [[(0.6, 0.6), (4.2, 0.6), (2.6, 3.0), (4.2, 3.0), (4.4, 5.4), (3.4, 6.4), (0.6, 6.4)]],
    "4": [[(3.4, 6.4), (3.4, 0.6), (0.4, 4.2), (4.4, 4.2)]],
    "5": [[(4.2, 0.6), (0.6, 0.6), (0.6, 3.0), (3.4, 3.0), (4.4, 4.0), (4.4, 5.4), (3.4, 6.4), (0.6, 6.4)]],
    "6": [[(3.8, 0.6), (1.0, 0.6), (0.4, 1.8), (0.4, 5.4), (1.2, 6.4), (3.6, 6.4), (4.4, 5.4), (4.4, 4.0), (3.4, 3.2), (0.4, 3.2)]],
    "7": [[(0.5, 0.6), (4.4, 0.6), (1.8, 6.4)]],
    "8": [[(1.2, 3.2), (0.5, 2.2), (0.5, 1.4), (1.3, 0.6), (3.5, 0.6), (4.3, 1.4), (4.3, 2.2), (3.4, 3.2), (1.2, 3.2), (0.4, 4.2), (0.4, 5.4), (1.3, 6.4), (3.5, 6.4), (4.4, 5.4), (4.4, 4.2), (3.4, 3.2)]],
    "9": [[(4.2, 3.4), (1.2, 3.4), (0.4, 2.4), (0.4, 1.4), (1.2, 0.6), (3.6, 0.6), (4.4, 1.6), (4.4, 5.4), (3.4, 6.4), (0.8, 6.4)]],
    "A": [[(0.4, 6.4), (2.4, 0.6), (4.4, 6.4)], [(1.2, 4.0), (3.6, 4.0)]],
    "B": [[(0.5, 0.6), (0.5, 6.4), (3.2, 6.4), (4.3, 5.4), (4.3, 4.2), (3.2, 3.4), (0.5, 3.4)], [(3.2, 3.4), (4.4, 2.4), (4.4, 1.4), (3.2, 0.6), (0.5, 0.6)]],
    "C": [[(4.2, 1.4), (3.2, 0.6), (1.4, 0.6), (0.5, 1.6), (0.5, 5.4), (1.4, 6.4), (3.2, 6.4), (4.2, 5.4)]],
    "D": [[(0.5, 0.6), (0.5, 6.4), (2.8, 6.4), (4.3, 5.0), (4.3, 2.0), (2.8, 0.6), (0.5, 0.6)]],
    "E": [[(4.2, 0.6), (0.5, 0.6), (0.5, 6.4), (4.2, 6.4)], [(0.5, 3.4), (3.2, 3.4)]],
    "F": [[(0.5, 6.4), (0.5, 0.6), (4.2, 0.6)], [(0.5, 3.4), (3.2, 3.4)]],
    "G": [[(4.2, 1.4), (3.2, 0.6), (1.4, 0.6), (0.5, 1.6), (0.5, 5.4), (1.4, 6.4), (3.4, 6.4), (4.3, 5.4), (4.3, 3.6), (2.6, 3.6)]],
    "H": [[(0.5, 0.6), (0.5, 6.4)], [(4.3, 0.6), (4.3, 6.4)], [(0.5, 3.4), (4.3, 3.4)]],
    "I": [[(1.2, 0.6), (3.6, 0.6)], [(2.4, 0.6), (2.4, 6.4)], [(1.2, 6.4), (3.6, 6.4)]],
    "J": [[(1.0, 0.6), (4.0, 0.6)], [(3.2, 0.6), (3.2, 5.2), (2.2, 6.4), (0.8, 6.4), (0.4, 5.4)]],
    "K": [[(0.5, 0.6), (0.5, 6.4)], [(4.2, 0.6), (0.5, 3.6), (4.2, 6.4)]],
    "L": [[(0.6, 0.6), (0.6, 6.4), (4.2, 6.4)]],
    "M": [[(0.4, 6.4), (0.4, 0.6), (2.4, 3.4), (4.4, 0.6), (4.4, 6.4)]],
    "N": [[(0.5, 6.4), (0.5, 0.6), (4.3, 6.4), (4.3, 0.6)]],
    "O": [[(1.2, 0.6), (3.6, 0.6), (4.4, 1.6), (4.4, 5.4), (3.6, 6.4), (1.2, 6.4), (0.4, 5.4), (0.4, 1.6), (1.2, 0.6)]],
    "P": [[(0.5, 6.4), (0.5, 0.6), (3.2, 0.6), (4.3, 1.6), (4.3, 2.8), (3.2, 3.6), (0.5, 3.6)]],
    "Q": [[(1.2, 0.6), (3.6, 0.6), (4.4, 1.6), (4.4, 5.0), (3.4, 6.2), (1.2, 6.2), (0.4, 5.0), (0.4, 1.6), (1.2, 0.6)], [(2.8, 4.6), (4.4, 6.4)]],
    "R": [[(0.5, 6.4), (0.5, 0.6), (3.2, 0.6), (4.3, 1.6), (4.3, 2.8), (3.2, 3.6), (0.5, 3.6)], [(2.4, 3.6), (4.4, 6.4)]],
    "S": [[(4.2, 1.4), (3.2, 0.6), (1.2, 0.6), (0.5, 1.6), (1.2, 3.2), (3.4, 3.8), (4.3, 5.0), (3.4, 6.4), (1.2, 6.4), (0.5, 5.4)]],
    "T": [[(0.4, 0.6), (4.4, 0.6)], [(2.4, 0.6), (2.4, 6.4)]],
    "U": [[(0.5, 0.6), (0.5, 5.2), (1.4, 6.4), (3.4, 6.4), (4.3, 5.2), (4.3, 0.6)]],
    "V": [[(0.4, 0.6), (2.4, 6.4), (4.4, 0.6)]],
    "W": [[(0.3, 0.6), (1.2, 6.4), (2.4, 3.2), (3.6, 6.4), (4.5, 0.6)]],
    "X": [[(0.5, 0.6), (4.3, 6.4)], [(4.3, 0.6), (0.5, 6.4)]],
    "Y": [[(0.4, 0.6), (2.4, 3.4), (4.4, 0.6)], [(2.4, 3.4), (2.4, 6.4)]],
    "Z": [[(0.5, 0.6), (4.3, 0.6), (0.5, 6.4), (4.3, 6.4)]],
}


def u(mm: float) -> float:
    return round(mm / 0.254, 3)


def X(mm: float) -> float:
    return round(OX + mm / 0.254, 3)


def Y(mm: float) -> float:
    return round(OY + mm / 0.254, 3)


gid_n = 1


def gid() -> str:
    global gid_n
    gid_n += 1
    return f"gge{gid_n}"


def pad(x: float, y: float, net: str, num: str, hole: float, size: float) -> str:
    return (
        f"PAD~ELLIPSE~{x}~{y}~{size}~{size}~11~{net}~{num}~{hole}"
        f"~~0~{gid()}~0~~Y~0~~0.2~{x},{y}"
    )


def track(net: str, pts: list[tuple[float, float]], width: float, layer: int) -> str:
    points = " ".join(f"{x} {y}" for x, y in pts)
    return f"TRACK~{width}~{layer}~{net}~{points}~{gid()}~0"


def silk_text(x_mm: float, y_mm: float, text: str, size: float = 3.2, layer: int = 3, mirror: int = 0) -> str:
    return f"TEXT~L~{X(x_mm)}~{Y(y_mm)}~0.6~0~{mirror}~{layer}~~{size}~{text}~~none~{gid()}~~0~"


def silk_rect(x_mm: float, y_mm: float, w_mm: float, h_mm: float, layer: int = 3) -> str:
    x, y, w, h = X(x_mm), Y(y_mm), u(w_mm), u(h_mm)
    return f"TRACK~0.7~{layer}~~{x} {y} {x + w} {y} {x + w} {y + h} {x} {y + h} {x} {y}~{gid()}~0"


class Board:
    def __init__(self) -> None:
        self.shapes: list[str] = []
        self.pads: list[dict] = []
        self.tracks: list[dict] = []
        self.vias: list[dict] = []
        self.holes: list[dict] = []
        self.labels: list[dict] = []

    def add_pad(self, x_mm: float, y_mm: float, net: str, num: str, hole: float, size: float) -> tuple[float, float]:
        x, y = X(x_mm), Y(y_mm)
        self.shapes.append(pad(x, y, net, num, hole, size))
        self.pads.append(
            {"x": x, "y": y, "net": net, "r": size / 2, "hole": hole, "xmm": x_mm, "ymm": y_mm, "size_mm": size * 0.254}
        )
        return x_mm, y_mm

    def add_track(self, net: str, pts_mm: list[tuple[float, float]], width_mm: float = 0.30, layer: int = 1) -> None:
        clean = [pts_mm[0]]
        for pt in pts_mm[1:]:
            if math.hypot(pt[0] - clean[-1][0], pt[1] - clean[-1][1]) > 0.01:
                clean.append(pt)
        if len(clean) < 2:
            return
        pts = [(X(x), Y(y)) for x, y in clean]
        width = u(width_mm)
        self.shapes.append(track(net, pts, width, layer))
        self.tracks.append({"net": net, "pts": pts, "width": width, "layer": layer, "pts_mm": clean, "width_mm": width_mm})

    def add_via(self, x_mm: float, y_mm: float, net: str) -> None:
        self.shapes.append(f"VIA~{X(x_mm)}~{Y(y_mm)}~{VIA_DIA}~{net}~{VIA_HOLE}~{gid()}~0")
        self.vias.append({"x": X(x_mm), "y": Y(y_mm), "xmm": x_mm, "ymm": y_mm, "net": net, "r": VIA_DIA / 2})

    def add_hole(self, x_mm: float, y_mm: float) -> None:
        self.shapes.append(f"HOLE~{X(x_mm)}~{Y(y_mm)}~{MOUNT_HOLE}~{gid()}~0")
        self.holes.append({"xmm": x_mm, "ymm": y_mm, "r_mm": 1.6})

    def add_label(self, x_mm: float, y_mm: float, text: str, size: float = 1.6, layer: int = 3, mirror: int = 0) -> None:
        self.shapes.append(silk_text(x_mm, y_mm, text, size, layer, mirror))
        self.labels.append({"x": x_mm, "y": y_mm, "text": text, "size": size, "layer": layer, "mirror": mirror})


def dist_point_seg(px: float, py: float, ax: float, ay: float, bx: float, by: float) -> float:
    dx, dy = bx - ax, by - ay
    if dx == 0 and dy == 0:
        return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


def _orient(ax: float, ay: float, bx: float, by: float, cx: float, cy: float) -> float:
    return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)


def segments_cross(a1, a2, b1, b2) -> bool:
    o1 = _orient(*a1, *a2, *b1)
    o2 = _orient(*a1, *a2, *b2)
    o3 = _orient(*b1, *b2, *a1)
    o4 = _orient(*b1, *b2, *a2)
    return o1 * o2 < 0 and o3 * o4 < 0


def dist_seg_seg(a1, a2, b1, b2) -> float:
    if segments_cross(a1, a2, b1, b2):
        return 0.0
    return min(
        dist_point_seg(a1[0], a1[1], b1[0], b1[1], b2[0], b2[1]),
        dist_point_seg(a2[0], a2[1], b1[0], b1[1], b2[0], b2[1]),
        dist_point_seg(b1[0], b1[1], a1[0], a1[1], a2[0], a2[1]),
        dist_point_seg(b2[0], b2[1], a1[0], a1[1], a2[0], a2[1]),
    )


def check_clearance(board: Board) -> list[str]:
    issues: list[str] = []
    mm = 0.254
    for tr in board.tracks:
        half = tr["width"] * mm / 2
        for x, y in tr["pts_mm"]:
            if x < 0.4 or y < 0.4 or x > BOARD_W - 0.4 or y > BOARD_H - 0.4:
                issues.append(f"{tr['net']} L{tr['layer']} leaves the board at ({x:.2f},{y:.2f})")
        for i in range(len(tr["pts"]) - 1):
            ax, ay = tr["pts"][i]
            bx, by = tr["pts"][i + 1]
            for pad_ in board.pads:
                if pad_["net"] and pad_["net"] == tr["net"]:
                    continue
                d = dist_point_seg(pad_["x"], pad_["y"], ax, ay, bx, by) * mm
                need = pad_["r"] * mm + half + 0.20
                if d < need:
                    issues.append(
                        f"{tr['net']} L{tr['layer']} hits pad {pad_['net'] or 'NC'} "
                        f"at ({pad_['xmm']:.2f},{pad_['ymm']:.2f}) d={d:.2f} need={need:.2f}"
                    )
            for via in board.vias:
                if via["net"] == tr["net"]:
                    continue
                d = dist_point_seg(via["x"], via["y"], ax, ay, bx, by) * mm
                need = via["r"] * mm + half + 0.20
                if d < need:
                    issues.append(
                        f"{tr['net']} L{tr['layer']} hits via {via['net']} "
                        f"at ({via['xmm']:.2f},{via['ymm']:.2f}) d={d:.2f}"
                    )
            for hole in board.holes:
                d = dist_point_seg(X(hole["xmm"]), Y(hole["ymm"]), ax, ay, bx, by) * mm
                if d < hole["r_mm"] + half + 0.25:
                    issues.append(f"{tr['net']} L{tr['layer']} hits mounting hole at ({hole['xmm']:.1f},{hole['ymm']:.1f})")
    for i, a in enumerate(board.tracks):
        for other in board.tracks[i + 1 :]:
            if a["layer"] != other["layer"] or a["net"] == other["net"]:
                continue
            hit = False
            for ai in range(len(a["pts"]) - 1):
                for bi in range(len(other["pts"]) - 1):
                    d = dist_seg_seg(a["pts"][ai], a["pts"][ai + 1], other["pts"][bi], other["pts"][bi + 1]) * mm
                    need = (a["width"] + other["width"]) * mm / 2 + 0.20
                    if d < need:
                        px, py = a["pts"][ai]
                        issues.append(
                            f"{a['net']} too close to {other['net']} d={d:.2f}mm "
                            f"near ({(px - OX) * 0.254:.2f},{(py - OY) * 0.254:.2f})"
                        )
                        hit = True
                        break
                if hit:
                    break
    for i, via in enumerate(board.vias):
        for other in board.vias[i + 1 :]:
            if via["net"] == other["net"]:
                continue
            d = math.hypot(via["xmm"] - other["xmm"], via["ymm"] - other["ymm"])
            if d < 1.05:
                issues.append(f"via {via['net']} too close to via {other['net']} d={d:.2f}")
        for pad_ in board.pads:
            if pad_["net"] == via["net"]:
                continue
            d = math.hypot(via["xmm"] - pad_["xmm"], via["ymm"] - pad_["ymm"])
            need = pad_["size_mm"] / 2 + 0.40 + 0.20
            if d < need:
                issues.append(
                    f"via {via['net']} hits pad {pad_['net'] or 'NC'} "
                    f"at ({pad_['xmm']:.2f},{pad_['ymm']:.2f}) d={d:.2f}"
                )
    issues.extend(check_connectivity(board))
    return issues


def check_connectivity(board: Board) -> list[str]:
    issues: list[str] = []
    nets = sorted({p["net"] for p in board.pads if p["net"]})
    for net in nets:
        items: list[dict] = []
        for pad_ in board.pads:
            if pad_["net"] == net:
                items.append({"kind": "pad", "x": pad_["xmm"], "y": pad_["ymm"], "r": pad_["size_mm"] / 2, "layers": {1, 2}})
        for via in board.vias:
            if via["net"] == net:
                items.append({"kind": "via", "x": via["xmm"], "y": via["ymm"], "r": 0.40, "layers": {1, 2}})
        for tr in board.tracks:
            if tr["net"] != net:
                continue
            for a, c in zip(tr["pts_mm"], tr["pts_mm"][1:]):
                items.append({"kind": "trk", "a": a, "c": c, "r": tr["width_mm"] / 2, "layers": {tr["layer"]}})
        parent = list(range(len(items)))

        def find(i: int) -> int:
            while parent[i] != i:
                parent[i] = parent[parent[i]]
                i = parent[i]
            return i

        def union(a: int, b: int) -> None:
            ra, rb = find(a), find(b)
            if ra != rb:
                parent[rb] = ra

        def touches(i: int, j: int) -> bool:
            a, b = items[i], items[j]
            if a["layers"].isdisjoint(b["layers"]):
                return False
            if a["kind"] != "trk" and b["kind"] != "trk":
                return math.hypot(a["x"] - b["x"], a["y"] - b["y"]) <= a["r"] + b["r"] + 0.05
            if a["kind"] == "trk" and b["kind"] == "trk":
                return dist_seg_seg(a["a"], a["c"], b["a"], b["c"]) <= a["r"] + b["r"] + 0.05
            trk, node = (a, b) if a["kind"] == "trk" else (b, a)
            return dist_point_seg(node["x"], node["y"], trk["a"][0], trk["a"][1], trk["c"][0], trk["c"][1]) <= node["r"] + trk["r"] + 0.05

        for i in range(len(items)):
            for j in range(i + 1, len(items)):
                if touches(i, j):
                    union(i, j)
        pads = [i for i, item in enumerate(items) if item["kind"] == "pad"]
        if not pads:
            continue
        root = find(pads[0])
        for i in pads[1:]:
            if find(i) != root:
                issues.append(f"open net {net} pad at ({items[i]['x']:.2f},{items[i]['y']:.2f})")
                break
        for i, item in enumerate(items):
            if item["kind"] == "via" and find(i) != root:
                issues.append(f"orphan via {net} at ({item['x']:.2f},{item['y']:.2f})")
    return issues


def esp_y(index: int) -> float:
    return ESP_USB_Y - index * 2.54


class Router:
    """Two-layer grid router. Same-net copper is a goal; other copper is a keepout."""

    def __init__(self, board: Board, cell: float = 0.40, clearance: float = 0.25) -> None:
        self.board = board
        self.cell = cell
        self.clearance = clearance
        self.nx = int(BOARD_W / cell) + 1
        self.ny = int(BOARD_H / cell) + 1

    def _ij(self, x: float, y: float) -> tuple[int, int]:
        return (
            max(0, min(self.nx - 1, int(round(x / self.cell)))),
            max(0, min(self.ny - 1, int(round(y / self.cell)))),
        )

    def _xy(self, ix: int, iy: int) -> tuple[float, float]:
        return ix * self.cell, iy * self.cell

    def _mark_circle(self, grid: list, cx: float, cy: float, radius: float) -> None:
        r = radius
        x0 = max(0, int((cx - r) / self.cell) - 1)
        x1 = min(self.nx - 1, int((cx + r) / self.cell) + 1)
        y0 = max(0, int((cy - r) / self.cell) - 1)
        y1 = min(self.ny - 1, int((cy + r) / self.cell) + 1)
        rr = r * r
        for iy in range(y0, y1 + 1):
            py = iy * self.cell
            for ix in range(x0, x1 + 1):
                px = ix * self.cell
                if (px - cx) ** 2 + (py - cy) ** 2 <= rr:
                    grid[iy][ix] = True

    def _mark_segment(self, grid: list, ax: float, ay: float, bx: float, by: float, radius: float) -> None:
        x0 = max(0, int((min(ax, bx) - radius) / self.cell) - 1)
        x1 = min(self.nx - 1, int((max(ax, bx) + radius) / self.cell) + 1)
        y0 = max(0, int((min(ay, by) - radius) / self.cell) - 1)
        y1 = min(self.ny - 1, int((max(ay, by) + radius) / self.cell) + 1)
        for iy in range(y0, y1 + 1):
            py = iy * self.cell
            for ix in range(x0, x1 + 1):
                px = ix * self.cell
                if dist_point_seg(px, py, ax, ay, bx, by) <= radius:
                    grid[iy][ix] = True

    def _copper_reaches_seed(self, net: str, x: float, y: float, seeds: list[tuple[float, float]]) -> bool:
        if any(math.hypot(x - sx, y - sy) < 0.20 for sx, sy in seeds):
            return True
        # Walk same-net tracks and vias until a seed pad is reached.
        nodes = [(x, y)]
        seen = set()
        pads = [(p["xmm"], p["ymm"], p["size_mm"] / 2) for p in self.board.pads if p["net"] == net]
        vias = [(v["xmm"], v["ymm"]) for v in self.board.vias if v["net"] == net]
        tracks = [tr for tr in self.board.tracks if tr["net"] == net]
        while nodes:
            cx, cy = nodes.pop()
            key = (round(cx, 2), round(cy, 2))
            if key in seen:
                continue
            seen.add(key)
            if any(math.hypot(cx - sx, cy - sy) < 0.25 for sx, sy in seeds):
                return True
            for px, py, radius in pads:
                if math.hypot(cx - px, cy - py) <= radius + 0.20 and any(math.hypot(px - sx, py - sy) < 0.05 for sx, sy in seeds):
                    return True
                if math.hypot(cx - px, cy - py) <= radius + 0.20:
                    nodes.append((px, py))
            for vx, vy in vias:
                if math.hypot(cx - vx, cy - vy) <= 0.55:
                    nodes.append((vx, vy))
            for tr in tracks:
                for a, c in zip(tr["pts_mm"], tr["pts_mm"][1:]):
                    if dist_point_seg(cx, cy, a[0], a[1], c[0], c[1]) <= tr["width_mm"] / 2 + 0.20:
                        nodes.append(a)
                        nodes.append(c)
        return False

    def _maps(self, net: str, half: float, seeds: list[tuple[float, float]]) -> tuple[list, list]:
        blocked = [[[False] * self.nx for _ in range(self.ny)] for _ in range(2)]
        goal = [[[False] * self.nx for _ in range(self.ny)] for _ in range(2)]
        edge = half + 0.45
        for iy in range(self.ny):
            for ix in range(self.nx):
                px, py = self._xy(ix, iy)
                if px < edge or py < edge or px > BOARD_W - edge or py > BOARD_H - edge:
                    blocked[0][iy][ix] = True
                    blocked[1][iy][ix] = True
        for pad_ in self.board.pads:
            if pad_["net"] == net and any(math.hypot(pad_["xmm"] - sx, pad_["ymm"] - sy) < 0.05 for sx, sy in seeds):
                ix, iy = self._ij(pad_["xmm"], pad_["ymm"])
                goal[0][iy][ix] = True
                goal[1][iy][ix] = True
                self._mark_circle(goal[0], pad_["xmm"], pad_["ymm"], max(0.30, pad_["size_mm"] / 2 - 0.15))
                self._mark_circle(goal[1], pad_["xmm"], pad_["ymm"], max(0.30, pad_["size_mm"] / 2 - 0.15))
                continue
            if pad_["net"] == net:
                continue
            radius = pad_["size_mm"] / 2 + half + self.clearance
            self._mark_circle(blocked[0], pad_["xmm"], pad_["ymm"], radius)
            self._mark_circle(blocked[1], pad_["xmm"], pad_["ymm"], radius)
        for hole in self.board.holes:
            radius = hole["r_mm"] + half + self.clearance
            self._mark_circle(blocked[0], hole["xmm"], hole["ymm"], radius)
            self._mark_circle(blocked[1], hole["xmm"], hole["ymm"], radius)
        for via in self.board.vias:
            if via["net"] == net:
                if self._copper_reaches_seed(net, via["xmm"], via["ymm"], seeds):
                    ix, iy = self._ij(via["xmm"], via["ymm"])
                    goal[0][iy][ix] = True
                    goal[1][iy][ix] = True
                continue
            radius = 0.40 + half + self.clearance
            self._mark_circle(blocked[0], via["xmm"], via["ymm"], radius)
            self._mark_circle(blocked[1], via["xmm"], via["ymm"], radius)
        for tr in self.board.tracks:
            layer = tr["layer"] - 1
            radius = tr["width_mm"] / 2 + half + self.clearance
            for a, c in zip(tr["pts_mm"], tr["pts_mm"][1:]):
                if tr["net"] == net and self._copper_reaches_seed(net, a[0], a[1], seeds):
                    self._mark_segment(goal[layer], a[0], a[1], c[0], c[1], max(half, 0.25))
                elif tr["net"] != net:
                    self._mark_segment(blocked[layer], a[0], a[1], c[0], c[1], radius)
        for layer in (0, 1):
            for iy in range(self.ny):
                for ix in range(self.nx):
                    if goal[layer][iy][ix]:
                        blocked[layer][iy][ix] = False
        return blocked, goal

    def _via_map(self, net: str) -> list:
        grid = [[False] * self.nx for _ in range(self.ny)]
        need = 0.40 + self.clearance
        for pad_ in self.board.pads:
            if pad_["net"] == net:
                continue
            self._mark_circle(grid, pad_["xmm"], pad_["ymm"], pad_["size_mm"] / 2 + need)
        for hole in self.board.holes:
            self._mark_circle(grid, hole["xmm"], hole["ymm"], hole["r_mm"] + need)
        for via in self.board.vias:
            if via["net"] == net:
                continue
            self._mark_circle(grid, via["xmm"], via["ymm"], 0.40 + need)
        for tr in self.board.tracks:
            if tr["net"] == net:
                continue
            radius = tr["width_mm"] / 2 + need
            for a, c in zip(tr["pts_mm"], tr["pts_mm"][1:]):
                self._mark_segment(grid, a[0], a[1], c[0], c[1], radius)
        return grid

    def _astar(self, net: str, start: tuple[float, float], half: float, seeds: list[tuple[float, float]]) -> list[tuple[int, int, int]] | None:
        import heapq

        blocked, goal = self._maps(net, half, seeds)
        via_blocked = self._via_map(net)
        sx, sy = self._ij(*start)
        starts = []
        for layer in (0, 1):
            if not blocked[layer][sy][sx] or goal[layer][sy][sx]:
                starts.append((sx, sy, layer))
        if not starts:
            starts = [(sx, sy, 0), (sx, sy, 1)]
        heap: list[tuple[float, int, int, int]] = []
        came: dict[tuple[int, int, int], tuple[int, int, int] | None] = {}
        cost = {}
        seq = 0
        for st in starts:
            heapq.heappush(heap, (0.0, seq, st[0], st[1], st[2]))
            seq += 1
            came[st] = None
            cost[st] = 0.0
        found = None
        steps = ((1, 0), (-1, 0), (0, 1), (0, -1))
        while heap:
            _, _, ix, iy, layer = heapq.heappop(heap)
            state = (ix, iy, layer)
            if goal[layer][iy][ix] and state not in starts and (ix, iy) != (sx, sy):
                found = state
                break
            if goal[layer][iy][ix] and math.hypot(ix - sx, iy - sy) > 1:
                found = state
                break
            for dx, dy in steps:
                nx, ny = ix + dx, iy + dy
                if not (0 <= nx < self.nx and 0 <= ny < self.ny):
                    continue
                if blocked[layer][ny][nx] and not goal[layer][ny][nx]:
                    continue
                nxt = (nx, ny, layer)
                ncost = cost[state] + 1.0
                if ncost < cost.get(nxt, 1e18):
                    cost[nxt] = ncost
                    came[nxt] = state
                    seq += 1
                    heapq.heappush(heap, (ncost, seq, nx, ny, layer))
            other = 1 - layer
            if not via_blocked[iy][ix] and (not blocked[other][iy][ix] or goal[other][iy][ix]):
                nxt = (ix, iy, other)
                ncost = cost[state] + 6.0
                if ncost < cost.get(nxt, 1e18):
                    cost[nxt] = ncost
                    came[nxt] = state
                    seq += 1
                    heapq.heappush(heap, (ncost, seq, ix, iy, other))
        if found is None:
            return None
        # Keep the via helper next to the search so a via is wider than the track.
        path = []
        cur: tuple[int, int, int] | None = found
        while cur is not None:
            path.append(cur)
            cur = came[cur]
        path.reverse()
        return path

    def _emit(self, net: str, path: list[tuple[int, int, int]], width: float, start: tuple[float, float]) -> None:
        if len(path) < 2:
            return
        # Snap the first point to the real pad, then follow the grid.
        pts_layers: list[tuple[float, float, int]] = [(start[0], start[1], path[0][2])]
        for ix, iy, layer in path:
            x, y = self._xy(ix, iy)
            pts_layers.append((x, y, layer))
        run: list[tuple[float, float]] = [(pts_layers[0][0], pts_layers[0][1])]
        layer = pts_layers[0][2]
        for x, y, lyr in pts_layers[1:]:
            if lyr != layer:
                if len(run) >= 2:
                    self.board.add_track(net, run, width, layer + 1)
                vx, vy = run[-1]
                self.board.add_via(vx, vy, net)
                run = [(vx, vy), (x, y)]
                layer = lyr
            else:
                run.append((x, y))
        if len(run) >= 2:
            # Drop duplicate consecutive points and collinear middles.
            clean = [run[0]]
            for pt in run[1:]:
                if math.hypot(pt[0] - clean[-1][0], pt[1] - clean[-1][1]) > 0.05:
                    clean.append(pt)
            simplified = [clean[0]]
            for i in range(1, len(clean) - 1):
                ax, ay = simplified[-1]
                bx, by = clean[i]
                cx, cy = clean[i + 1]
                if abs((bx - ax) * (cy - by) - (by - ay) * (cx - bx)) > 0.02:
                    simplified.append(clean[i])
            simplified.append(clean[-1])
            self.board.add_track(net, simplified, width, layer + 1)
        self._snap_ends(net)

    def _snap_ends(self, net: str) -> None:
        pads = [p for p in self.board.pads if p["net"] == net]
        for pad_ in pads:
            touched = False
            for tr in self.board.tracks:
                if tr["net"] != net:
                    continue
                for a, c in zip(tr["pts_mm"], tr["pts_mm"][1:]):
                    if dist_point_seg(pad_["xmm"], pad_["ymm"], a[0], a[1], c[0], c[1]) <= pad_["size_mm"] / 2:
                        touched = True
                        break
                if touched:
                    break
            if touched:
                continue
            # Pull the nearest same-net track end onto this pad.
            best = None
            for tr in self.board.tracks:
                if tr["net"] != net:
                    continue
                for end in (tr["pts_mm"][0], tr["pts_mm"][-1]):
                    d = math.hypot(end[0] - pad_["xmm"], end[1] - pad_["ymm"])
                    if best is None or d < best[0]:
                        best = (d, end, tr["layer"], tr["width_mm"])
            if best and best[0] < 1.2:
                self.board.add_track(net, [best[1], (pad_["xmm"], pad_["ymm"])], best[3], best[2])

    def route_net(self, net: str, width: float) -> list[str]:
        pads = [(p["xmm"], p["ymm"]) for p in self.board.pads if p["net"] == net]
        if len(pads) < 2:
            return []
        failed = []
        connected = [pads[0]]
        pending = pads[1:]
        half = width / 2
        guard = 0
        while pending and guard < 40:
            guard += 1
            pending.sort(key=lambda p: min(math.hypot(p[0] - c[0], p[1] - c[1]) for c in connected))
            target = pending.pop(0)
            path = self._astar(net, target, half, connected)
            if path is None:
                failed.append(f"route failed {net} from ({target[0]:.2f},{target[1]:.2f})")
                continue
            self._emit(net, path, width, target)
            connected.append(target)
        return failed


def route_board(board: Board) -> list[str]:
    router = Router(board)
    order = [
        ("5V", 0.80),
        ("3V3", 0.50),
        ("MQ_AO", 0.30),
        ("MQ_ADC", 0.30),
        ("SDA1", 0.30),
        ("SCL1", 0.30),
        ("SDA2", 0.30),
        ("SCL2", 0.30),
        ("IN4", 0.30),
        ("IN1", 0.30),
        ("IN2", 0.30),
        ("IN3", 0.30),
        ("GND", 0.45),
    ]
    failed: list[str] = []
    for net, width in order:
        print("routing", net, flush=True)
        net_failed = router.route_net(net, width)
        if net_failed:
            print("retry", net, flush=True)
            finer = Router(board, cell=0.25, clearance=0.20)
            net_failed = finer.route_net(net, width)
        failed.extend(net_failed)
    return failed


def build_pcb() -> tuple[dict, list[str], Board]:
    b = Board()
    x0, y0, x1, y1 = X(0), Y(0), X(BOARD_W), Y(BOARD_H)
    b.shapes.append(f"TRACK~1~10~~{x0} {y0} {x1} {y0} {x1} {y1} {x0} {y1} {x0} {y0}~{gid()}~0")

    b.add_label(34.0, 3.4, "ONIO NODE S1", 2.4)
    b.shapes.append(silk_rect(29.8, 18.8, 33.8, 42.8))
    b.add_label(40.2, 17.8, "U1 ESP32", 1.8)
    b.add_label(42.4, 60.4, "USB", 1.6)
    b.add_label(30.0, 21.8, "TL", 1.6)
    b.shapes.append(
        f"TRACK~0.6~3~~{X(30.4)} {Y(19.6)} {X(32.6)} {Y(19.6)} {X(30.4)} {Y(21.8)} {X(30.4)} {Y(19.6)}~{gid()}~0"
    )

    for mx, my in ((4.5, 4.5), (85.5, 4.5), (4.5, 75.5), (85.5, 75.5)):
        b.add_hole(mx, my)

    b.add_pad(9.0, 74.0, "5V", "1", TERM_HOLE, TERM_PAD)
    b.add_pad(14.08, 74.0, "GND", "2", TERM_HOLE, TERM_PAD)
    b.shapes.append(silk_rect(6.2, 71.6, 10.6, 4.8))
    b.add_label(6.4, 70.8, "J1 5V IN", 1.5)
    b.add_label(7.6, 77.6, "+", 1.8)
    b.add_label(13.0, 77.6, "-", 1.8)

    left_nets = ["5V", "GND", "IN4", "", "", "IN2", "IN1", "IN3", "SCL2", "SDA2", "", "MQ_ADC", "", "", ""]
    right_nets = ["3V3", "GND", "", "", "", "", "", "", "", "", "SDA1", "", "", "SCL1", ""]
    left_pin_names = ["VIN", "GND", "D13", "D12", "D14", "D27", "D26", "D25", "D33", "D32", "D35", "D34", "VN", "VP", "EN"]
    right_pin_names = ["3V3", "GND", "D15", "D2", "D4", "RX2", "TX2", "D5", "D18", "D19", "D21", "RX0", "TX0", "D22", "D23"]
    for i, net in enumerate(left_nets):
        b.add_pad(ESP_L, esp_y(i), net, str(i + 1), HEADER_HOLE, HEADER_PAD)
        if net:
            b.add_label(26.2, esp_y(i) + 0.35, left_pin_names[i], 1.15)
    for i, net in enumerate(right_nets):
        b.add_pad(ESP_R, esp_y(i), net, str(i + 16), HEADER_HOLE, HEADER_PAD)
        if net:
            b.add_label(60.8, esp_y(i) + 0.35, right_pin_names[i], 1.15)

    headers = {
        "J3": (10.0, ["3V3", "GND", "SDA1", "SCL1"], "J3 CORE"),
        "J5": (26.0, ["3V3", "GND", "SDA1", "SCL1"], "J5 OLED"),
        "J4": (43.0, ["3V3", "GND", "SDA2", "SCL2"], "J4 TOP"),
        "J6": (62.0, ["5V", "GND", "MQ_AO", ""], "J6 MQ"),
    }
    header_xy: dict[tuple[str, int], tuple[float, float]] = {}
    for name, (x, pin_nets, label) in headers.items():
        b.add_label(x - 0.2, 8.7, label, 1.35)
        for i, net in enumerate(pin_nets):
            px = x + i * 2.54
            b.add_pad(px, HDR_Y, net, str(i + 1), HEADER_HOLE, HEADER_PAD)
            header_xy[(name, i)] = (px, HDR_Y)

    relay_nets = ["5V", "GND", "IN1", "IN2", "IN3", "IN4"]
    relay_xy: dict[str, tuple[float, float]] = {}
    b.add_label(29.4, 71.8, "J2 RELAY", 1.5)
    for i, net in enumerate(relay_nets):
        px = 30.0 + i * 2.54
        b.add_pad(px, 74.0, net, str(i + 1), HEADER_HOLE, HEADER_PAD)
        relay_xy[net] = (px, 74.0)
        b.add_label(px - 0.9, 77.2, net, 1.15)
    b.add_label(29.6, 78.8, "FAN PAD UV AUX", 1.15)

    resistors = [
        ("R1", 7.0, 64.8, "MQ_AO", "MQ_ADC", "10k"),
        ("R2", 18.5, 64.8, "MQ_ADC", "GND", "20k"),
        ("R3", 31.0, 64.8, "3V3", "SDA1", "4k7"),
        ("R4", 43.0, 64.8, "3V3", "SCL1", "4k7"),
        ("R5", 55.0, 64.8, "3V3", "SDA2", "4k7"),
        ("R6", 67.0, 64.8, "3V3", "SCL2", "4k7"),
    ]
    rpad: dict[str, tuple[tuple[float, float], tuple[float, float]]] = {}
    for name, x, y, n1, n2, val in resistors:
        p1 = b.add_pad(x, y, n1, "1", RES_HOLE, RES_PAD)
        p2 = b.add_pad(x + 7.62, y, n2, "2", RES_HOLE, RES_PAD)
        b.shapes.append(silk_rect(x + 1.3, y - 1.05, 5.0, 2.1))
        b.add_label(x + 0.4, y - 1.8, f"{name} {val}", 1.2)
        rpad[name] = (p1, p2)

    # The left ESP32 GND pad sits between VIN and the relay nets. Give it a
    # short escape before those nets are routed, then join it to the GND net.
    gnd_escape = (38.2, esp_y(1))
    b.add_track("GND", [(ESP_L, esp_y(1)), gnd_escape], 0.40, 1)
    b.add_via(gnd_escape[0], gnd_escape[1], "GND")

    b.add_label(64.0, 30.0, "ONIO", 4.2, layer=4, mirror=1)
    b.add_label(72.0, 36.5, "by Akash Shahade", 2.2, layer=4, mirror=1)
    b.add_label(68.0, 41.5, "Copyright 2027", 2.0, layer=4, mirror=1)
    b.add_label(66.0, 46.0, "NODE S1  2 LAYER", 1.6, layer=4, mirror=1)

    route_failures = route_board(b)

    pour = f"M {X(1.6)} {Y(1.6)} L {X(88.4)} {Y(1.6)} L {X(88.4)} {Y(78.4)} L {X(1.6)} {Y(78.4)} Z"
    b.shapes.append(f"COPPERAREA~1~2~GND~{pour}~1.0~solid~{gid()}~spoke~yes~[]~0")

    issues = route_failures + check_clearance(b)
    pcb = {
        "head": {
            "docType": "3",
            "editorVersion": "6.5.51",
            "newgId": True,
            "c_para": {"title": "Onio Node S1 Breakout"},
            "x": OX,
            "y": OY,
            "hasIdFlag": True,
        },
        "canvas": f"CA~1000~1000~#000000~yes~#FFFFFF~10~1000~1000~line~0.5~mm~1~45~~0.5~{OX}~{OY}~1~yes",
        "shape": b.shapes,
        "layers": [
            "1~TopLayer~#FF0000~true~true~true~",
            "2~BottomLayer~#0000FF~true~false~true~",
            "3~TopSilkLayer~#FFCC00~true~false~true~",
            "4~BottomSilkLayer~#66CC33~true~false~true~",
            "5~TopPasteMaskLayer~#808080~true~false~true~",
            "6~BottomPasteMaskLayer~#800000~true~false~true~",
            "7~TopSolderMaskLayer~#800080~true~false~true~0.3",
            "8~BottomSolderMaskLayer~#AA00FF~true~false~true~0.3",
            "9~Ratlines~#6464FF~true~false~true~",
            "10~BoardOutLine~#FF00FF~true~false~true~",
            "11~Multi-Layer~#C0C0C0~true~false~true~",
            "12~Document~#FFFFFF~true~false~true~",
        ],
        "objects": [
            "All~true~false",
            "Component~true~true",
            "Prefix~true~true",
            "Name~true~false",
            "Track~true~true",
            "Pad~true~true",
            "Via~true~true",
            "Hole~true~true",
            "Copper_Area~true~true",
            "Text~true~true",
            "Rect~true~true",
        ],
        "BBox": {"x": x0, "y": y0, "width": x1 - x0, "height": y1 - y0},
        "preference": {"hideFootprints": "", "hideNets": ""},
        "DRCRULE": {
            "Default": {"trackWidth": 1, "clearance": 0.6, "viaHoleDiameter": 2.4, "viaHoleD": 1.2},
            "isRealtime": False,
            "checkObjectToCopperarea": True,
            "showDRCRangeLine": True,
        },
        "netColors": {},
    }
    return pcb, issues, b


def sch_text(x, y, text, size="10pt"):
    return f"T~L~{x}~{y}~0~#000000~Arial~{size}~~~~comment~{text}~1~start~{gid()}~0"


def sch_wire(pts):
    points = " ".join(f"{x} {y}" for x, y in pts)
    return f"W~{points}~#008800~1~0~none~{gid()}~0"


def sch_label(x, y, name):
    return f"N~{x}~{y}~0~#0000ff~{name}~{gid()}~start~{x + 2}~{y - 2}~Times New Roman~7pt~0"


def sch_box(x, y, w, h, title):
    return [
        f"R~{x}~{y}~~~{w}~{h}~#000000~1~0~none~{gid()}~0~",
        sch_text(x + 8, y + 16, title, "11pt"),
    ]


def build_sch() -> dict:
    shapes = [
        sch_text(40, 28, "Onio Node S1 ESP32 breakout", "16pt"),
        sch_text(40, 48, "2-layer board. ESP32 DevKit, sensor headers, OLED, and a 6-pin relay breakout.", "9pt"),
        sch_text(40, 64, "SHT40 and OLED are 3.3 V. MQ-136 is 5 V. Relay loads use their own supply.", "9pt"),
    ]
    blocks = [
        (40, 90, 170, 90, "J1 5V IN", [("+", "5V"), ("-", "GND")]),
        (250, 90, 230, 250, "U1 ESP32 DevKit V1", [
            ("VIN", "5V"), ("3V3", "3V3"), ("GND", "GND"),
            ("D21", "SDA1"), ("D22", "SCL1"), ("D32", "SDA2"), ("D33", "SCL2"),
            ("D34", "MQ_ADC"), ("D26", "IN1"), ("D27", "IN2"), ("D25", "IN3"), ("D13", "IN4"),
        ]),
        (530, 90, 200, 170, "J2 RELAY", [
            ("5V", "5V"), ("GND", "GND"), ("IN1", "IN1"), ("IN2", "IN2"), ("IN3", "IN3"), ("IN4", "IN4"),
        ]),
        (40, 210, 170, 120, "J3 SHT40 CORE", [("1", "3V3"), ("2", "GND"), ("3", "SDA1"), ("4", "SCL1")]),
        (40, 350, 170, 120, "J5 OLED", [("1", "3V3"), ("2", "GND"), ("3", "SDA1"), ("4", "SCL1")]),
        (250, 370, 170, 120, "J4 SHT40 TOP", [("1", "3V3"), ("2", "GND"), ("3", "SDA2"), ("4", "SCL2")]),
        (460, 280, 170, 120, "J6 MQ-136", [("1", "5V"), ("2", "GND"), ("3", "MQ_AO"), ("4", "DO")]),
        (460, 420, 250, 140, "DIVIDER / PULL-UPS", [
            ("R1", "10k"), ("R2", "20k"), ("R3 R4", "4k7"), ("R5 R6", "4k7"),
        ]),
    ]
    for x, y, w, h, title, pins in blocks:
        shapes.extend(sch_box(x, y, w, h, title))
        for i, (pin, net) in enumerate(pins):
            py = y + 38 + i * 16
            shapes.append(sch_text(x + 10, py, f"{pin}  {net}", "8pt"))
            shapes.append(sch_wire([(x + w, py - 4), (x + w + 18, py - 4)]))
            shapes.append(sch_label(x + w + 20, py - 4, net.split()[0]))
    shapes.append(sch_text(40, 590, "GPIO26 fan IN1, GPIO27 cooling IN2, GPIO25 UV-C IN3, GPIO13 aux IN4. Use a 5 V active-low relay board.", "9pt"))
    shapes.append(sch_text(40, 610, "R1 10k from MQ AO to GPIO34. R2 20k from GPIO34 to GND. 4.7k pull-ups on both I2C buses.", "9pt"))
    return {
        "editorVersion": "6.5.51",
        "docType": "5",
        "title": "Onio Node S1 Breakout",
        "description": "ESP32 breakout for Onio sensors, OLED, and relay wiring",
        "colors": {},
        "schematics": [{
            "docType": "1",
            "title": "Breakout",
            "description": "",
            "dataStr": {
                "head": {
                    "docType": "1",
                    "editorVersion": "6.5.51",
                    "newgId": True,
                    "c_para": {"Prefix Start": "1"},
                    "c_spiceCmd": "null",
                    "hasIdFlag": True,
                    "x": "0",
                    "y": "0",
                },
                "canvas": "CA~1200~800~#FFFFFF~yes~#CCCCCC~10~1200~800~line~10~pixel~5~0~0",
                "shape": shapes,
                "BBox": {"x": 20, "y": 10, "width": 760, "height": 620},
                "colors": {},
            },
        }],
    }


def render_preview(board: Board, path: Path) -> None:
    from PIL import Image, ImageDraw, ImageFont

    scale = 11
    margin = 28
    img = Image.new("RGB", (int(BOARD_W * scale) + margin * 2, int(BOARD_H * scale) + margin * 2), "#1b1b1b")
    draw = ImageDraw.Draw(img)
    try:
        small = ImageFont.truetype("arial.ttf", 10)
    except OSError:
        small = ImageFont.load_default()

    def px(xmm: float, ymm: float) -> tuple[int, int]:
        return margin + int(xmm * scale), margin + int(ymm * scale)

    draw.rectangle([px(0, 0), px(BOARD_W, BOARD_H)], fill="#0d3b24", outline="#d8d8d8", width=2)
    colors = {
        "5V": "#e23b3b", "3V3": "#f0a202", "GND": "#4c78ff",
        "SDA1": "#3ddc97", "SCL1": "#2bb673", "SDA2": "#7ad7f0", "SCL2": "#3aa0c8",
        "MQ_AO": "#d67bff", "MQ_ADC": "#b14cff",
        "IN1": "#ffd166", "IN2": "#f4a261", "IN3": "#e76f51", "IN4": "#e9c46a",
    }
    for tr in board.tracks:
        pts = [px(x, y) for x, y in tr["pts_mm"]]
        if len(pts) >= 2:
            color = "#7aa2ff" if tr["layer"] == 2 else colors.get(tr["net"], "#ffffff")
            draw.line(pts, fill=color, width=max(2, int(tr["width_mm"] * scale)))
    for via in board.vias:
        cx, cy = px(via["xmm"], via["ymm"])
        draw.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill="#f2f2f2")
    for pad_ in board.pads:
        r = max(3, int(pad_["size_mm"] * scale / 2))
        cx, cy = px(pad_["xmm"], pad_["ymm"])
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=colors.get(pad_["net"], "#cfcfcf"), outline="#111111")
    for hole in board.holes:
        cx, cy = px(hole["xmm"], hole["ymm"])
        draw.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], outline="#eeeeee", width=2)
    draw.rectangle([px(29.8, 18.8), px(63.6, 61.6)], outline="#f2f2f2", width=1)
    for label in board.labels:
        if label["layer"] != 3:
            continue
        draw.text(px(label["x"], label["y"] - 1.2), label["text"], fill="#f4f4f4", font=small)
    img.save(path)

    back = Image.new("RGB", img.size, "#1b1b1b")
    bdraw = ImageDraw.Draw(back)
    bdraw.rectangle([px(0, 0), px(BOARD_W, BOARD_H)], fill="#0d3b24", outline="#d8d8d8", width=2)
    for label in board.labels:
        if label["layer"] != 4:
            continue
        # Show the back as it reads when the board is flipped left-right.
        bdraw.text(px(BOARD_W - label["x"], label["y"] - 1.2), label["text"], fill="#f4f4f4", font=small)
    back.save(path.with_name("onio-carrier-back.png"))


class Gerber:
    def __init__(self) -> None:
        self.apertures: dict[str, tuple[int, str]] = {}
        self.ops: list[str] = []
        self.next_d = 10
        self.current: int | None = None

    def use(self, key: str, definition: str) -> None:
        if key not in self.apertures:
            self.apertures[key] = (self.next_d, definition)
            self.next_d += 1
        code = self.apertures[key][0]
        if self.current != code:
            self.ops.append(f"D{code}*")
            self.current = code

    def flash(self, x: float, y: float) -> None:
        self.ops.append(f"X{self.coord(x)}Y{self.coord(y)}D03*")

    def move(self, x: float, y: float) -> None:
        self.ops.append(f"X{self.coord(x)}Y{self.coord(y)}D02*")

    def draw_to(self, x: float, y: float) -> None:
        self.ops.append(f"X{self.coord(x)}Y{self.coord(y)}D01*")

    @staticmethod
    def coord(mm: float) -> str:
        return f"{int(round(mm * 1_000_000)):d}"

    def dumps(self) -> str:
        lines = ["G04 Onio Node S1*", "%FSLAX46Y46*%", "%MOMM*%", "%LPD*%"]
        for code, definition in self.apertures.values():
            lines.append(f"%ADD{code}{definition}*%")
        lines.append("G01*")
        lines.extend(self.ops)
        lines.append("M02*")
        return "\n".join(lines) + "\n"


def gy(ymm: float) -> float:
    return BOARD_H - ymm


def draw_silk_text(g: Gerber, x: float, y: float, text: str, size: float, mirror: bool) -> None:
    scale = size / 7.0
    cursor = 0.0
    g.use("C0.150", "C,0.150")
    for ch in text.upper():
        glyph = FONT.get(ch, FONT.get(ch.upper(), []))
        for poly in glyph:
            pts = []
            for gx, gy_ in poly:
                px = x + (cursor + gx) * scale
                py = y + gy_ * scale
                if mirror:
                    px = BOARD_W - px
                pts.append((px, gy(py)))
            if not pts:
                continue
            g.move(*pts[0])
            for pt in pts[1:]:
                g.draw_to(*pt)
        cursor += 5.4


def write_gerbers(board: Board, folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)

    def copper(layer: int) -> str:
        g = Gerber()
        for pad_ in board.pads:
            g.use(f"C{pad_['size_mm']:.3f}", f"C,{pad_['size_mm']:.3f}")
            g.flash(pad_["xmm"], gy(pad_["ymm"]))
        for via in board.vias:
            g.use("C0.800", "C,0.800")
            g.flash(via["xmm"], gy(via["ymm"]))
        for tr in board.tracks:
            if tr["layer"] != layer:
                continue
            g.use(f"C{tr['width_mm']:.3f}", f"C,{tr['width_mm']:.3f}")
            pts = tr["pts_mm"]
            g.move(pts[0][0], gy(pts[0][1]))
            for x, y in pts[1:]:
                g.draw_to(x, gy(y))
        if layer == 2:
            emit_ground_pour(g, board)
        return g.dumps()

    def mask() -> str:
        g = Gerber()
        for pad_ in board.pads:
            opening = pad_["size_mm"] + 0.10
            g.use(f"C{opening:.3f}", f"C,{opening:.3f}")
            g.flash(pad_["xmm"], gy(pad_["ymm"]))
        for via in board.vias:
            g.use("C0.900", "C,0.900")
            g.flash(via["xmm"], gy(via["ymm"]))
        return g.dumps()

    def outline() -> str:
        g = Gerber()
        g.use("C0.100", "C,0.100")
        g.move(0, 0)
        g.draw_to(BOARD_W, 0)
        g.draw_to(BOARD_W, BOARD_H)
        g.draw_to(0, BOARD_H)
        g.draw_to(0, 0)
        return g.dumps()

    def silk(layer: int) -> str:
        g = Gerber()
        g.use("C0.150", "C,0.150")
        boxes = []
        if layer == 3:
            boxes = [(29.8, 18.8, 33.8, 42.8), (6.2, 71.6, 10.6, 4.8)]
            boxes += [(x + 1.3, 63.75, 5.0, 2.1) for x in (7.0, 18.5, 31.0, 43.0, 55.0, 67.0)]
            boxes.append((30.4, 19.6, 2.2, 2.2))
        for x, y, w, h in boxes:
            yb = gy(y + h)
            g.move(x, yb)
            g.draw_to(x + w, yb)
            g.draw_to(x + w, yb + h)
            g.draw_to(x, yb + h)
            g.draw_to(x, yb)
        for label in board.labels:
            if label["layer"] != layer:
                continue
            draw_silk_text(g, label["x"], label["y"], label["text"], label["size"], mirror=(layer == 4))
        return g.dumps()

    (folder / "onio-F_Cu.GTL").write_text(copper(1), encoding="ascii")
    (folder / "onio-B_Cu.GBL").write_text(copper(2), encoding="ascii")
    (folder / "onio-F_Mask.GTS").write_text(mask(), encoding="ascii")
    (folder / "onio-B_Mask.GBS").write_text(mask(), encoding="ascii")
    (folder / "onio-F_Silk.GTO").write_text(silk(3), encoding="ascii")
    (folder / "onio-B_Silk.GBO").write_text(silk(4), encoding="ascii")
    (folder / "onio-Edge_Cuts.GKO").write_text(outline(), encoding="ascii")
    (folder / "onio.DRL").write_text(drill_file(board), encoding="ascii")


def emit_ground_pour(g: Gerber, board: Board) -> None:
    step = 0.20
    clearance = 0.25
    nx = int(BOARD_W / step)
    ny = int(BOARD_H / step)
    blocked = [[False] * nx for _ in range(ny)]

    def block_circle(cx: float, cy: float, radius: float) -> None:
        r = radius + clearance
        x0 = max(0, int((cx - r) / step))
        x1 = min(nx - 1, int((cx + r) / step))
        y0 = max(0, int((cy - r) / step))
        y1 = min(ny - 1, int((cy + r) / step))
        rr = r * r
        for iy in range(y0, y1 + 1):
            py = (iy + 0.5) * step
            for ix in range(x0, x1 + 1):
                px = (ix + 0.5) * step
                if (px - cx) ** 2 + (py - cy) ** 2 <= rr:
                    blocked[iy][ix] = True

    def block_segment(ax: float, ay: float, bx: float, by: float, radius: float) -> None:
        r = radius + clearance
        x0 = max(0, int((min(ax, bx) - r) / step))
        x1 = min(nx - 1, int((max(ax, bx) + r) / step))
        y0 = max(0, int((min(ay, by) - r) / step))
        y1 = min(ny - 1, int((max(ay, by) + r) / step))
        for iy in range(y0, y1 + 1):
            py = (iy + 0.5) * step
            for ix in range(x0, x1 + 1):
                px = (ix + 0.5) * step
                if dist_point_seg(px, py, ax, ay, bx, by) <= r:
                    blocked[iy][ix] = True

    margin = 0.40
    for iy in range(ny):
        for ix in range(nx):
            px = (ix + 0.5) * step
            py = (iy + 0.5) * step
            if px < margin or py < margin or px > BOARD_W - margin or py > BOARD_H - margin:
                blocked[iy][ix] = True
    for pad_ in board.pads:
        if pad_["net"] != "GND":
            block_circle(pad_["xmm"], pad_["ymm"], pad_["size_mm"] / 2)
    for via in board.vias:
        if via["net"] != "GND":
            block_circle(via["xmm"], via["ymm"], 0.40)
    for hole in board.holes:
        block_circle(hole["xmm"], hole["ymm"], hole["r_mm"])
    for tr in board.tracks:
        if tr["layer"] != 2 or tr["net"] == "GND":
            continue
        for a, c in zip(tr["pts_mm"], tr["pts_mm"][1:]):
            block_segment(a[0], a[1], c[0], c[1], tr["width_mm"] / 2)

    started = False
    for iy in range(ny):
        ix = 0
        while ix < nx:
            if blocked[iy][ix]:
                ix += 1
                continue
            start = ix
            while ix < nx and not blocked[iy][ix]:
                ix += 1
            x_a = start * step
            x_b = ix * step
            y_a = BOARD_H - (iy + 1) * step
            y_b = BOARD_H - iy * step
            if not started:
                g.ops.append("G36*")
                started = True
            else:
                g.ops.append("G37*")
                g.ops.append("G36*")
            g.ops.append(f"X{g.coord(x_a)}Y{g.coord(y_a)}D02*")
            g.ops.append(f"X{g.coord(x_b)}Y{g.coord(y_a)}D01*")
            g.ops.append(f"X{g.coord(x_b)}Y{g.coord(y_b)}D01*")
            g.ops.append(f"X{g.coord(x_a)}Y{g.coord(y_b)}D01*")
            g.ops.append(f"X{g.coord(x_a)}Y{g.coord(y_a)}D01*")
    if started:
        g.ops.append("G37*")


def drill_file(board: Board) -> str:
    holes: dict[float, list[tuple[float, float]]] = {}
    for pad_ in board.pads:
        holes.setdefault(round(pad_["hole"] * 0.254, 2), []).append((pad_["xmm"], gy(pad_["ymm"])))
    holes.setdefault(0.40, [])
    for via in board.vias:
        holes[0.40].append((via["xmm"], gy(via["ymm"])))
    holes.setdefault(3.20, [])
    for hole in board.holes:
        holes[3.20].append((hole["xmm"], gy(hole["ymm"])))
    lines = ["M48", "METRIC,TZ"]
    tools = sorted(d for d, pts in holes.items() if pts)
    for i, dia in enumerate(tools, start=1):
        lines.append(f"T{i:02d}C{dia:.2f}")
    lines.append("%")
    for i, dia in enumerate(tools, start=1):
        lines.append(f"T{i:02d}")
        for x, y in holes[dia]:
            lines.append(f"X{x:.3f}Y{y:.3f}")
    lines.append("M30")
    return "\n".join(lines) + "\n"


def main() -> None:
    pcb, issues, board = build_pcb()
    pcb_path = OUT / "onio-carrier-pcb.json"
    sch_path = OUT / "onio-carrier-schematic.json"
    pcb_path.write_text(json.dumps(pcb, indent=2), encoding="utf-8")
    sch_path.write_text(json.dumps(build_sch(), indent=2), encoding="utf-8")
    zip_path = OUT / "onio-carrier-easyeda.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.write(pcb_path, pcb_path.name)
        zf.write(sch_path, sch_path.name)
    render_preview(board, OUT / "onio-carrier-preview.png")
    gerber_dir = OUT / "gerber"
    write_gerbers(board, gerber_dir)
    gerber_zip = OUT / "onio-carrier-gerber.zip"
    with zipfile.ZipFile(gerber_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for path in sorted(gerber_dir.iterdir()):
            zf.write(path, path.name)
    print("wrote", pcb_path)
    print("wrote", gerber_zip)
    print("board", BOARD_W, "x", BOARD_H, "mm")
    print("pcb shapes", len(pcb["shape"]))
    print("clearance issues", len(issues))
    for item in issues:
        print("ISSUE", item)


if __name__ == "__main__":
    main()
