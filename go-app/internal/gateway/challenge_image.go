package gateway

import (
	"bytes"
	"encoding/base64"
	"image"
	"image/color"
	"image/draw"
	"image/png"
	"math/rand/v2"
)

var digitSegments = [...]uint8{0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f}

func challengeImage(code string) string {
	img := image.NewRGBA(image.Rect(0, 0, 240, 65))
	draw.Draw(img, img.Bounds(), image.NewUniform(color.RGBA{245, 247, 250, 255}), image.Point{}, draw.Src)
	for range 900 {
		img.Set(rand.IntN(240), rand.IntN(65), color.RGBA{139, 153, 172, 255})
	}
	segments := []image.Rectangle{
		image.Rect(4, 0, 22, 4), image.Rect(21, 3, 25, 19), image.Rect(21, 22, 25, 38),
		image.Rect(4, 37, 22, 41), image.Rect(0, 22, 4, 38), image.Rect(0, 3, 4, 19), image.Rect(4, 18, 22, 22),
	}
	for i, digit := range code {
		if digit < '0' || digit > '9' {
			continue
		}
		offset := image.Pt(10+i*39+rand.IntN(8), 9+rand.IntN(8))
		ink := image.NewUniform(color.RGBA{25, uint8(30 + rand.IntN(45)), 85, 255})
		for j, segment := range segments {
			if digitSegments[digit-'0']&(1<<j) != 0 {
				draw.Draw(img, segment.Add(offset), ink, image.Point{}, draw.Src)
			}
		}
	}
	var output bytes.Buffer
	_ = png.Encode(&output, img)
	return base64.StdEncoding.EncodeToString(output.Bytes())
}
