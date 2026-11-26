import struct
import os

dist_dir = os.path.join(os.path.dirname(__file__), '..', 'dist')
public_dir = os.path.join(os.path.dirname(__file__), '..', 'public')

png_path = os.path.join(public_dir, 'pwa-192x192.png')
if os.path.exists(png_path):
    with open(png_path, 'rb') as f:
        png_data = f.read()

    # ICONDIR (6 bytes): reserved=0, type=1, count=1
    icondir = struct.pack('<HHH', 0, 1, 1)

    # ICONDIRENTRY (16 bytes)
    direntry = struct.pack('<BBBBHHII', 192, 192, 0, 0, 1, 32, len(png_data), 22)

    ico_data = icondir + direntry + png_data
    for out_dir in [public_dir, dist_dir]:
        if os.path.exists(out_dir):
            ico_file = os.path.join(out_dir, 'app.ico')
            with open(ico_file, 'wb') as f:
                f.write(ico_data)
            print(f"[generate-ico] Saved {ico_file} ({len(ico_data)} bytes)")
