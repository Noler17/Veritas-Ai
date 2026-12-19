#!/bin/bash
set -eo pipefail
cd "$(dirname "$0")"
# Supply the original ElevenLabs MP3 as the first argument. Needs @napi-rs/canvas, numpy and ffmpeg.
python score.py
node film.cjs | ffmpeg -loglevel error -y -f mjpeg -framerate 24 -i pipe:0 -i "$1" -i score.wav -filter_complex "[1:a]atrim=end=82.12,asetpts=PTS-STARTPTS,afade=t=out:st=82:d=0.12,apad=whole_dur=83,pan=stereo|c0=c0|c1=c0[v];[v][2:a]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=8,aresample=48000,afade=t=out:st=82.7:d=0.29[out]" -map 0:v -map "[out]" -c:v libx264 -threads 6 -preset veryfast -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -t 83 north-yard.mp4
ffmpeg -loglevel error -ss 31 -i north-yard.mp4 -frames:v 1 -q:v 2 -y poster.jpg
