#!/bin/sh
# Tạo lại toàn bộ dữ liệu. Chạy trong thư mục dự án: sh tools/build-all.sh <thư mục dữ liệu thô> <đường dẫn geo-tz/dist/find-all.js>
set -e
node tools/build-ports.js "$1/ports.csv" ports.js "$2"
node tools/build-info.js "$1/ports.csv" port-info.js
node tools/build-land.js "$1/ne_50m_land.json" "$1/lakes.json" land.js
node tools/build-net.js "$1/m10km.json" net.js
node tools/build-grid.js "$1" grid.js
node tools/build-marks.js "$1" marks.js
