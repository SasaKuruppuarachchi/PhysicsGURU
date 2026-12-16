#!/usr/bin/env bash
# Turn a Playwright demo recording (.webm, 780 × 1688 with the page in the top-left quarter) into
# an MP4 for a phone: crop the page, scale it back to 780 × 1688, H.264 main profile, fast start.
# 1600 kbit/s keeps a 4–5 minute demo under the 30 MiB remote-file limit (1800 gave 29.96 MiB).
#   scripts/video.sh <in.webm> <out.mp4> [kbit/s=1600]
# Needs GStreamer (gst-launch-1.0 with vp9dec, x264enc, mp4mux); no system ffmpeg is required.
# To replace the end of an earlier video instead of recording again, see
# docs/EXPERIMENT_PLAYBOOK.md ("Demo video": cut with Playwright's ffmpeg, join raw frames).
set -euo pipefail
in=${1:?usage: scripts/video.sh <in.webm> <out.mp4> [kbit/s]}
out=${2:?usage: scripts/video.sh <in.webm> <out.mp4> [kbit/s]}
rate=${3:-1600}
gst-launch-1.0 -q filesrc location="$in" ! matroskademux ! vp9dec \
  ! videocrop right=390 bottom=844 ! videoscale method=lanczos \
  ! video/x-raw,width=780,height=1688 ! videoconvert ! video/x-raw,format=I420 \
  ! x264enc speed-preset=slow bitrate="$rate" key-int-max=50 ! video/x-h264,profile=main \
  ! mp4mux faststart=true ! filesink location="$out"
ls -l "$out"
