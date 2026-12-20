(() => {
  "use strict";

  // The yellow board (ESP32-32E, 2.8" ILI9341) hanging from a keychain, its screen running the temari-camera
  // firmware. Drawn with WebGL 2 and nothing else; the data (images/2026/dont-poke-me-data.js) is built by
  // yellow_board/3d/make_tile.py.

  const media = document.querySelector(".dontPokeMe");
  const canvas = media?.querySelector(".dontPokeMeView");
  const poster = media?.querySelector(".dontPokeMePoster");
  const loadingStatus = media?.querySelector(".puiViewerStatus");
  if (!canvas) return;
  const tile = media.closest(".tile") ?? media;
  const dataUrl = new URL("../images/2026/dont-poke-me-data.js?v=20261220-1", document.currentScript.src).href;

  // --- the temari-camera firmware's screen (viewer/temari.js) ---
  // The temari-camera firmware's screen, in JavaScript: the same MPEG-1 decoder (pl_mpeg with the yellow_board in-place
  // patches), the same Interaction state machine and the same compositing over the site QR background, so the 3D board
  // shows exactly what the real panel shows (without the iPhone camera, which the firmware also falls back from).
  //
  // Sources this mirrors line by line:
  //   temari-camera/lib/mpeg1/pl_mpeg.h          (video decoder, PLM_IN_PLACE)
  //   video-player/src/temari-interactive/MpegPlayer.h, Interaction.h, SpriteMask.h
  //   temari-camera/lib/mpeg1/YuvToRgb565.h, temari-camera/src/Composite.h, temari-camera/src/main.cpp

  const VLC = {
    MACROBLOCK_ADDRESS_INCREMENT: Int32Array.from([2,0,0,1,4,0,6,0,8,0,10,0,0,3,0,2,12,0,14,0,0,5,0,4,16,0,18,0,0,7,0,6,20,0,22,0,24,0,26,0,28,0,30,0,32,0,34,0,36,0,38,0,0,9,0,8,-1,0,40,0,-1,0,42,0,44,0,46,0,0,15,0,14,0,13,0,12,0,11,0,10,48,0,50,0,52,0,54,0,56,0,58,0,60,0,62,0,64,0,-1,0,-1,0,66,0,68,0,70,0,72,0,74,0,76,0,78,0,0,21,0,20,0,19,0,18,0,17,0,16,0,35,-1,0,-1,0,0,34,0,33,0,32,0,31,0,30,0,29,0,28,0,27,0,26,0,25,0,24,0,23,0,22]),
    MACROBLOCK_TYPE_INTRA: Int32Array.from([2,0,0,1,-1,0,0,17]),
    MACROBLOCK_TYPE_PREDICTIVE: Int32Array.from([2,0,0,10,4,0,0,2,6,0,0,8,8,0,10,0,12,0,0,18,0,26,0,1,-1,0,0,17]),
    MACROBLOCK_TYPE_B: Int32Array.from([2,0,4,0,6,0,8,0,0,12,0,14,10,0,12,0,0,4,0,6,14,0,16,0,0,8,0,10,18,0,20,0,0,30,0,1,-1,0,0,17,0,22,0,26]),
    CODE_BLOCK_PATTERN: Int32Array.from([2,0,4,0,6,0,8,0,10,0,12,0,14,0,16,0,18,0,20,0,22,0,24,0,26,0,0,60,28,0,30,0,32,0,34,0,36,0,38,0,40,0,42,0,44,0,46,0,0,32,0,16,0,8,0,4,48,0,50,0,52,0,54,0,56,0,58,0,60,0,62,0,0,62,0,2,0,61,0,1,0,56,0,52,0,44,0,28,0,40,0,20,0,48,0,12,64,0,66,0,68,0,70,0,72,0,74,0,76,0,78,0,80,0,82,0,84,0,86,0,0,63,0,3,0,36,0,24,88,0,90,0,92,0,94,0,96,0,98,0,100,0,102,0,104,0,106,0,108,0,110,0,112,0,114,0,116,0,118,0,0,34,0,18,0,10,0,6,0,33,0,17,0,9,0,5,-1,0,120,0,122,0,124,0,0,58,0,54,0,46,0,30,0,57,0,53,0,45,0,29,0,38,0,26,0,37,0,25,0,43,0,23,0,51,0,15,0,42,0,22,0,50,0,14,0,41,0,21,0,49,0,13,0,35,0,19,0,11,0,7,0,39,0,27,0,59,0,55,0,47,0,31]),
    MOTION: Int32Array.from([2,0,0,0,4,0,6,0,8,0,10,0,0,1,0,-1,12,0,14,0,0,2,0,-2,16,0,18,0,0,3,0,-3,20,0,22,0,24,0,26,0,-1,0,28,0,30,0,32,0,34,0,36,0,0,4,0,-4,-1,0,38,0,40,0,42,0,0,7,0,-7,0,6,0,-6,0,5,0,-5,44,0,46,0,48,0,50,0,52,0,54,0,56,0,58,0,60,0,62,0,64,0,66,0,0,10,0,-10,0,9,0,-9,0,8,0,-8,0,16,0,-16,0,15,0,-15,0,14,0,-14,0,13,0,-13,0,12,0,-12,0,11,0,-11]),
    DCT_SIZE_LUMINANCE: Int32Array.from([2,0,4,0,0,1,0,2,6,0,8,0,0,0,0,3,0,4,10,0,0,5,12,0,0,6,14,0,0,7,16,0,0,8,-1,0]),
    DCT_SIZE_CHROMINANCE: Int32Array.from([2,0,4,0,0,0,0,1,0,2,6,0,0,3,8,0,0,4,10,0,0,5,12,0,0,6,14,0,0,7,16,0,0,8,-1,0]),
    DCT_COEFF: Int32Array.from([2,0,0,1,4,0,6,0,8,0,10,0,12,0,0,257,14,0,16,0,18,0,20,0,0,2,0,513,22,0,24,0,26,0,28,0,30,0,0,3,0,1025,0,769,32,0,0,65535,34,0,36,0,0,1793,0,1537,0,258,0,1281,38,0,40,0,42,0,44,0,0,514,0,2305,0,4,0,2049,46,0,48,0,50,0,52,0,54,0,56,0,58,0,60,0,0,3329,0,6,0,3073,0,2817,0,770,0,259,0,5,0,2561,62,0,64,0,66,0,68,0,70,0,72,0,74,0,76,0,78,0,80,0,82,0,84,0,86,0,88,0,90,0,92,0,0,4097,0,1282,0,7,0,515,0,260,0,3841,0,3585,0,1026,94,0,96,0,98,0,100,0,102,0,104,0,106,0,108,0,110,0,112,0,114,0,116,0,118,0,120,0,122,0,124,0,-1,0,126,0,128,0,130,0,132,0,134,0,136,0,138,0,140,0,142,0,144,0,146,0,148,0,150,0,152,0,154,0,0,11,0,2050,0,1027,0,10,0,516,0,1794,0,5377,0,5121,0,9,0,4865,0,4609,0,261,0,771,0,8,0,1538,0,4353,156,0,158,0,160,0,162,0,164,0,166,0,168,0,170,0,172,0,174,0,176,0,178,0,180,0,182,0,0,2562,0,2306,0,1283,0,772,0,517,0,263,0,262,0,15,0,14,0,13,0,12,0,6657,0,6401,0,6145,0,5889,0,5633,184,0,186,0,188,0,190,0,192,0,194,0,196,0,198,0,200,0,202,0,204,0,206,0,0,31,0,30,0,29,0,28,0,27,0,26,0,25,0,24,0,23,0,22,0,21,0,20,0,19,0,18,0,17,0,16,208,0,210,0,212,0,214,0,216,0,218,0,220,0,222,0,0,40,0,39,0,38,0,37,0,36,0,35,0,34,0,33,0,32,0,270,0,269,0,268,0,267,0,266,0,265,0,264,0,274,0,273,0,272,0,271,0,1539,0,4098,0,3842,0,3586,0,3330,0,3074,0,2818,0,7937,0,7681,0,7425,0,7169,0,6913]),
  };

  const ZIG_ZAG = Uint8Array.from([
    0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28,
    35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63]);
  const INTRA_QUANT = Uint8Array.from([
    8, 16, 19, 22, 26, 27, 29, 34, 16, 16, 22, 24, 27, 29, 34, 37, 19, 22, 26, 27, 29, 34, 34, 38, 22, 22, 26, 27, 29, 34, 37, 40,
    22, 26, 27, 29, 32, 35, 40, 48, 26, 27, 29, 32, 35, 40, 48, 58, 26, 27, 29, 34, 38, 46, 56, 69, 27, 29, 35, 38, 46, 56, 69, 83]);
  const PREMULTIPLIER = Uint8Array.from([
    32, 44, 42, 38, 32, 25, 17, 9, 44, 62, 58, 52, 44, 35, 24, 12, 42, 58, 55, 49, 42, 33, 23, 12, 38, 52, 49, 44, 38, 30, 20, 10,
    32, 44, 42, 38, 32, 25, 17, 9, 25, 35, 33, 30, 25, 20, 14, 7, 17, 24, 23, 20, 17, 14, 9, 5, 9, 12, 12, 10, 9, 7, 5, 2]);
  const MACROBLOCK_TYPE = [null, VLC.MACROBLOCK_TYPE_INTRA, VLC.MACROBLOCK_TYPE_PREDICTIVE, VLC.MACROBLOCK_TYPE_B];
  const DCT_SIZE = [VLC.DCT_SIZE_LUMINANCE, VLC.DCT_SIZE_CHROMINANCE, VLC.DCT_SIZE_CHROMINANCE];

  const START_SEQUENCE = 0xb3, START_PICTURE = 0x00, START_EXTENSION = 0xb5, START_USER_DATA = 0xb2;
  const PICTURE_INTRA = 1, PICTURE_PREDICTIVE = 2, PICTURE_B = 3;

  // plm_buffer over a fixed memory range
  class Bits {
    constructor(bytes, start, length) {
      this.bytes = bytes;
      this.start = start;
      this.length = length;
      this.bit = 0;
    }
    has(count) { return this.length * 8 - this.bit >= count; }
    read(count) {
      if (!this.has(count)) return 0;
      let value = 0;
      while (count) {
        const current = this.bytes[this.start + (this.bit >> 3)];
        const remaining = 8 - (this.bit & 7);
        const read = remaining < count ? remaining : count;
        const shift = remaining - read;
        value = (value << read) | ((current >> shift) & (0xff >> (8 - read)));
        this.bit += read;
        count -= read;
      }
      return value;
    }
    skip(count) { if (this.has(count)) this.bit += count; }
    align() { this.bit = ((this.bit + 7) >> 3) << 3; }
    seek(position) { if (position < this.length) this.bit = position << 3; }
    nextStartCode() {
      this.align();
      const b = this.bytes;
      while (this.has(40)) {
        const i = this.start + (this.bit >> 3);
        if (b[i] === 0 && b[i + 1] === 0 && b[i + 2] === 1) {
          this.bit = ((this.bit >> 3) + 4) << 3;
          return b[i + 3];
        }
        this.bit += 8;
      }
      return -1;
    }
    findStartCode(code) {
      for (;;) {
        const current = this.nextStartCode();
        if (current === code || current === -1) return current;
      }
    }
    peekNonZero(count) {
      if (!this.has(count)) return false;
      const value = this.read(count);
      this.bit -= count;
      return value !== 0;
    }
    vlc(table) {
      let index = 0, value = 0;
      do {
        const entry = (index + this.read(1)) << 1;
        index = table[entry];
        value = table[entry + 1];
      } while (index > 0);
      return value;
    }
  }

  // plm_set_static_planes: one frame and the row windows, shared by every clip like on the board.
  const MAX_W = 240, MAX_H = 320;
  const STATIC = {
    y: new Uint8Array(MAX_W * MAX_H), cb: new Uint8Array(MAX_W * MAX_H / 4), cr: new Uint8Array(MAX_W * MAX_H / 4),
    wy: new Uint8Array(MAX_W * 33), wcb: new Uint8Array(MAX_W / 2 * 17), wcr: new Uint8Array(MAX_W / 2 * 17),
  };

  const clampByte = (n) => (n < 0 ? 0 : n > 255 ? 255 : n);

  class Video {
    constructor(bits) {
      this.bits = bits;
      this.hasHeader = false;
      this.hasReference = false;
      this.pictureType = 0;
      this.fw = { fullPx: 0, rSize: 0, h: 0, v: 0, isSet: 0 };
      this.bw = { fullPx: 0, rSize: 0, h: 0, v: 0, isSet: 0 };
      this.dc = [128, 128, 128];
      this.block = new Int32Array(64);
      this.intraQuant = new Uint8Array(64);
      this.nonIntraQuant = new Uint8Array(64);
      this.windowMisses = 0;
      this.startCode = bits.findStartCode(START_SEQUENCE);
      if (this.startCode !== -1) this.decodeSequenceHeader();
    }

    checkHeader() {
      if (this.hasHeader) return true;
      if (this.startCode !== START_SEQUENCE) this.startCode = this.bits.findStartCode(START_SEQUENCE);
      if (this.startCode === -1) return false;
      return this.decodeSequenceHeader();
    }

    decodeSequenceHeader() {
      const b = this.bits;
      if (!b.has(64 + 2 * 64 * 8)) return false;
      this.width = b.read(12);
      this.height = b.read(12);
      if (this.width <= 0 || this.height <= 0) return false;
      b.read(4);  // pixel aspect ratio
      b.read(4);  // picture rate
      b.skip(18 + 1 + 10 + 1);
      if (b.read(1)) for (let i = 0; i < 64; i++) this.intraQuant[ZIG_ZAG[i]] = b.read(8);
      else this.intraQuant.set(INTRA_QUANT);
      if (b.read(1)) for (let i = 0; i < 64; i++) this.nonIntraQuant[ZIG_ZAG[i]] = b.read(8);
      else this.nonIntraQuant.fill(16);
      this.mbWidth = (this.width + 15) >> 4;
      this.mbHeight = (this.height + 15) >> 4;
      this.mbSize = this.mbWidth * this.mbHeight;
      this.lumaWidth = this.mbWidth << 4;
      this.lumaHeight = this.mbHeight << 4;
      this.chromaWidth = this.mbWidth << 3;
      if (this.lumaWidth * this.lumaHeight > STATIC.y.length) throw new Error('clip larger than the panel');
      this.y = STATIC.y; this.cb = STATIC.cb; this.cr = STATIC.cr;
      this.wy = STATIC.wy; this.wcb = STATIC.wcb; this.wcr = STATIC.wcr;
      this.hasHeader = true;
      return true;
    }

    seekPicture(offset) {
      this.bits.seek(offset);
      this.startCode = -1;
      this.hasReference = false;
    }

    // plm_video_decode with no_delay set: true once the planes hold the next picture.
    decode() {
      if (!this.checkHeader()) return false;
      if (this.startCode !== START_PICTURE) {
        this.startCode = this.bits.findStartCode(START_PICTURE);
        if (this.startCode === -1) return false;
      }
      this.decodePicture();
      return true;
    }

    decodePicture() {
      const b = this.bits;
      b.skip(10);
      this.pictureType = b.read(3);
      b.skip(16);
      if (this.pictureType <= 0 || this.pictureType > PICTURE_B) return;
      if (this.pictureType === PICTURE_PREDICTIVE || this.pictureType === PICTURE_B) {
        this.fw.fullPx = b.read(1);
        const fCode = b.read(3);
        if (fCode === 0) return;
        this.fw.rSize = fCode - 1;
      }
      if (this.pictureType === PICTURE_B) {
        this.bw.fullPx = b.read(1);
        const fCode = b.read(3);
        if (fCode === 0) return;
        this.bw.rSize = fCode - 1;
        return;  // B pictures need a second reference frame
      }
      this.windowRow = -1;
      do {
        this.startCode = b.nextStartCode();
      } while (this.startCode === START_EXTENSION || this.startCode === START_USER_DATA);
      while (this.startCode >= 0x01 && this.startCode <= 0xaf) {
        this.decodeSlice(this.startCode & 0xff);
        if (this.macroblockAddress >= this.mbSize - 1) break;
        this.startCode = b.nextStartCode();
      }
    }

    decodeSlice(slice) {
      const b = this.bits;
      this.sliceBegin = true;
      this.macroblockAddress = (slice - 1) * this.mbWidth - 1;
      this.bw.h = this.fw.h = 0;
      this.bw.v = this.fw.v = 0;
      this.dc[0] = this.dc[1] = this.dc[2] = 128;
      this.quantizerScale = b.read(5);
      while (b.read(1)) b.skip(8);
      do {
        this.decodeMacroblock();
      } while (this.macroblockAddress < this.mbSize - 1 && b.peekNonZero(23));
    }

    windowShift(window, plane, width, bs, row) {
      window.copyWithin(0, bs * width, bs * width + (bs + 1) * width);
      window.set(plane.subarray(row * bs * width, row * bs * width + bs * width), (bs + 1) * width);
    }

    windowAdvance() {
      while (this.windowRow < this.mbRow) {
        this.windowRow++;
        this.windowShift(this.wy, this.y, this.lumaWidth, 16, this.windowRow);
        this.windowShift(this.wcb, this.cb, this.chromaWidth, 8, this.windowRow);
        this.windowShift(this.wcr, this.cr, this.chromaWidth, 8, this.windowRow);
      }
    }

    decodeMacroblock() {
      const b = this.bits;
      let increment = 0;
      let t = b.vlc(VLC.MACROBLOCK_ADDRESS_INCREMENT);
      while (t === 34) t = b.vlc(VLC.MACROBLOCK_ADDRESS_INCREMENT);
      while (t === 35) {
        increment += 33;
        t = b.vlc(VLC.MACROBLOCK_ADDRESS_INCREMENT);
      }
      increment += t;
      if (this.sliceBegin) {
        this.sliceBegin = false;
        this.macroblockAddress += increment;
      } else {
        if (this.macroblockAddress + increment >= this.mbSize) return;
        if (increment > 1) {
          this.dc[0] = this.dc[1] = this.dc[2] = 128;
          if (this.pictureType === PICTURE_PREDICTIVE) {
            this.fw.h = 0;
            this.fw.v = 0;
          }
        }
        while (increment > 1) {
          this.macroblockAddress++;
          this.mbRow = (this.macroblockAddress / this.mbWidth) | 0;
          this.mbCol = this.macroblockAddress % this.mbWidth;
          this.windowAdvance();
          this.predictMacroblock();
          increment--;
        }
        this.macroblockAddress++;
      }
      this.mbRow = (this.macroblockAddress / this.mbWidth) | 0;
      this.mbCol = this.macroblockAddress % this.mbWidth;
      if (this.mbCol >= this.mbWidth || this.mbRow >= this.mbHeight) return;
      this.windowAdvance();

      this.macroblockType = b.vlc(MACROBLOCK_TYPE[this.pictureType]);
      this.macroblockIntra = this.macroblockType & 0x01;
      this.fw.isSet = this.macroblockType & 0x08;
      this.bw.isSet = this.macroblockType & 0x04;
      if ((this.macroblockType & 0x10) !== 0) this.quantizerScale = b.read(5);
      if (this.macroblockIntra) {
        this.bw.h = this.fw.h = 0;
        this.bw.v = this.fw.v = 0;
      } else {
        this.dc[0] = this.dc[1] = this.dc[2] = 128;
        this.decodeMotionVectors();
        this.predictMacroblock();
      }
      const cbp = (this.macroblockType & 0x02) !== 0 ? b.vlc(VLC.CODE_BLOCK_PATTERN) : (this.macroblockIntra ? 0x3f : 0);
      for (let block = 0, mask = 0x20; block < 6; block++) {
        if ((cbp & mask) !== 0) this.decodeBlock(block);
        mask >>= 1;
      }
    }

    decodeMotionVectors() {
      if (this.fw.isSet) {
        this.fw.h = this.decodeMotionVector(this.fw.rSize, this.fw.h);
        this.fw.v = this.decodeMotionVector(this.fw.rSize, this.fw.v);
      } else if (this.pictureType === PICTURE_PREDICTIVE) {
        this.fw.h = 0;
        this.fw.v = 0;
      }
      if (this.bw.isSet) {
        this.bw.h = this.decodeMotionVector(this.bw.rSize, this.bw.h);
        this.bw.v = this.decodeMotionVector(this.bw.rSize, this.bw.v);
      }
    }

    decodeMotionVector(rSize, motion) {
      const fscale = 1 << rSize;
      const mCode = this.bits.vlc(VLC.MOTION);
      let d;
      if (mCode !== 0 && fscale !== 1) {
        const r = this.bits.read(rSize);
        d = ((Math.abs(mCode) - 1) << rSize) + r + 1;
        if (mCode < 0) d = -d;
      } else {
        d = mCode;
      }
      motion += d;
      if (motion > (fscale << 4) - 1) motion -= fscale << 5;
      else if (motion < -(fscale << 4)) motion += fscale << 5;
      return motion;
    }

    predictMacroblock() {
      let h = this.fw.h, v = this.fw.v;
      if (this.fw.fullPx) {
        h <<= 1;
        v <<= 1;
      }
      // B pictures are never decoded (the board's builds have none)
      this.copyInPlace(this.y, this.wy, h, v, 16);
      this.copyInPlace(this.cr, this.wcr, (h / 2) | 0, (v / 2) | 0, 8);
      this.copyInPlace(this.cb, this.wcb, (h / 2) | 0, (v / 2) | 0, 8);
    }

    // Motion compensated copy where source rows already overwritten in this picture come from the row window.
    copyInPlace(plane, window, motionH, motionV, bs) {
      const dw = this.mbWidth * bs;
      const rows = this.mbHeight * bs;
      const hp = motionH >> 1, vp = motionV >> 1;
      const oddH = motionH & 1, oddV = motionV & 1;
      const col = this.mbCol * bs + hp;
      if (col < 0 || col + bs + oddH > dw) {
        this.windowMisses++;
        return;
      }
      const top = this.mbRow * bs;
      const windowTop = top - bs - 1;
      const windowEnd = top + bs;
      let d = top * dw + this.mbCol * bs;
      for (let y = 0; y < bs; y++, d += dw) {
        let r0 = top + vp + y;
        let r1 = r0 + oddV;
        if (r0 < windowTop || r1 >= rows) {
          this.windowMisses++;
          r0 = r0 < windowTop ? windowTop : r0;
          r1 = r1 >= rows ? rows - 1 : r1;
        }
        const a0 = r0 < windowEnd ? window : plane, s0 = (r0 < windowEnd ? (r0 - windowTop) * dw : r0 * dw) + col;
        const a1 = r1 < windowEnd ? window : plane, s1 = (r1 < windowEnd ? (r1 - windowTop) * dw : r1 * dw) + col;
        if (!oddH && !oddV) {
          for (let x = 0; x < bs; x++) plane[d + x] = a0[s0 + x];
        } else if (!oddH) {
          for (let x = 0; x < bs; x++) plane[d + x] = (a0[s0 + x] + a1[s1 + x] + 1) >> 1;
        } else if (!oddV) {
          for (let x = 0; x < bs; x++) plane[d + x] = (a0[s0 + x] + a0[s0 + x + 1] + 1) >> 1;
        } else {
          for (let x = 0; x < bs; x++) plane[d + x] = (a0[s0 + x] + a0[s0 + x + 1] + a1[s1 + x] + a1[s1 + x + 1] + 2) >> 2;
        }
      }
    }

    decodeBlock(block) {
      const b = this.bits;
      const s = this.block;
      let n = 0;
      let quant;
      if (this.macroblockIntra) {
        const planeIndex = block > 3 ? block - 3 : 0;
        const predictor = this.dc[planeIndex];
        const dctSize = b.vlc(DCT_SIZE[planeIndex]);
        if (dctSize > 0) {
          const differential = b.read(dctSize);
          s[0] = (differential & (1 << (dctSize - 1))) !== 0
            ? predictor + differential
            : predictor + (-(1 << dctSize) | (differential + 1));
        } else {
          s[0] = predictor;
        }
        this.dc[planeIndex] = s[0];
        s[0] <<= 3 + 5;
        quant = this.intraQuant;
        n = 1;
      } else {
        quant = this.nonIntraQuant;
      }
      let level = 0;
      for (;;) {
        let run = 0;
        const coeff = b.vlc(VLC.DCT_COEFF) & 0xffff;
        if (coeff === 0x0001 && n > 0 && b.read(1) === 0) break;  // end_of_block
        if (coeff === 0xffff) {
          run = b.read(6);
          level = b.read(8);
          if (level === 0) level = b.read(8);
          else if (level === 128) level = b.read(8) - 256;
          else if (level > 128) level = level - 256;
        } else {
          run = coeff >> 8;
          level = coeff & 0xff;
          if (b.read(1)) level = -level;
        }
        n += run;
        if (n < 0 || n >= 64) return;
        const z = ZIG_ZAG[n];
        n++;
        level <<= 1;
        if (!this.macroblockIntra) level += level < 0 ? -1 : 1;
        level = (level * this.quantizerScale * quant[z]) >> 4;
        if ((level & 1) === 0) level -= level > 0 ? 1 : -1;
        if (level > 2047) level = 2047;
        else if (level < -2048) level = -2048;
        s[z] = level * PREMULTIPLIER[z];
      }

      let d, dw, di;
      if (block < 4) {
        d = this.y;
        dw = this.lumaWidth;
        di = (this.mbRow * this.lumaWidth + this.mbCol) << 4;
        if ((block & 1) !== 0) di += 8;
        if ((block & 2) !== 0) di += this.lumaWidth << 3;
      } else {
        d = block === 4 ? this.cb : this.cr;
        dw = this.chromaWidth;
        di = ((this.mbRow * this.lumaWidth) << 2) + (this.mbCol << 3);
      }
      const scan = dw - 8;
      if (this.macroblockIntra) {
        if (n === 1) {
          const value = clampByte((s[0] + 128) >> 8);
          for (let y = 0; y < 8; y++, di += scan) for (let x = 0; x < 8; x++) d[di++] = value;
          s[0] = 0;
        } else {
          idct(s);
          for (let y = 0, si = 0; y < 8; y++, di += scan) for (let x = 0; x < 8; x++) d[di++] = clampByte(s[si++]);
          s.fill(0);
        }
      } else if (n === 1) {
        const value = (s[0] + 128) >> 8;
        for (let y = 0; y < 8; y++, di += scan) for (let x = 0; x < 8; x++, di++) d[di] = clampByte(d[di] + value);
        s[0] = 0;
      } else {
        idct(s);
        for (let y = 0, si = 0; y < 8; y++, di += scan) for (let x = 0; x < 8; x++, di++) d[di] = clampByte(d[di] + s[si++]);
        s.fill(0);
      }
    }
  }

  function idct(block) {
    let b1, b3, b4, b6, b7, tmp1, tmp2, m0, x0, x1, x2, x3, x4, y3, y4, y5, y6, y7;
    for (let i = 0; i < 8; ++i) {
      b1 = block[32 + i];
      b3 = block[16 + i] + block[48 + i];
      b4 = block[40 + i] - block[24 + i];
      tmp1 = block[8 + i] + block[56 + i];
      tmp2 = block[24 + i] + block[40 + i];
      b6 = block[8 + i] - block[56 + i];
      b7 = tmp1 + tmp2;
      m0 = block[i];
      x4 = ((b6 * 473 - b4 * 196 + 128) >> 8) - b7;
      x0 = x4 - (((tmp1 - tmp2) * 362 + 128) >> 8);
      x1 = m0 - b1;
      x2 = (((block[16 + i] - block[48 + i]) * 362 + 128) >> 8) - b3;
      x3 = m0 + b1;
      y3 = x1 + x2;
      y4 = x3 + b3;
      y5 = x1 - x2;
      y6 = x3 - b3;
      y7 = -x0 - ((b4 * 473 + b6 * 196 + 128) >> 8);
      block[i] = b7 + y4;
      block[8 + i] = x4 + y3;
      block[16 + i] = y5 - x0;
      block[24 + i] = y6 - y7;
      block[32 + i] = y6 + y7;
      block[40 + i] = x0 + y5;
      block[48 + i] = y3 - x4;
      block[56 + i] = y4 - b7;
    }
    for (let i = 0; i < 64; i += 8) {
      b1 = block[4 + i];
      b3 = block[2 + i] + block[6 + i];
      b4 = block[5 + i] - block[3 + i];
      tmp1 = block[1 + i] + block[7 + i];
      tmp2 = block[3 + i] + block[5 + i];
      b6 = block[1 + i] - block[7 + i];
      b7 = tmp1 + tmp2;
      m0 = block[i];
      x4 = ((b6 * 473 - b4 * 196 + 128) >> 8) - b7;
      x0 = x4 - (((tmp1 - tmp2) * 362 + 128) >> 8);
      x1 = m0 - b1;
      x2 = (((block[2 + i] - block[6 + i]) * 362 + 128) >> 8) - b3;
      x3 = m0 + b1;
      y3 = x1 + x2;
      y4 = x3 + b3;
      y5 = x1 - x2;
      y6 = x3 - b3;
      y7 = -x0 - ((b4 * 473 + b6 * 196 + 128) >> 8);
      block[i] = (b7 + y4 + 128) >> 8;
      block[1 + i] = (x4 + y3 + 128) >> 8;
      block[2 + i] = (y5 - x0 + 128) >> 8;
      block[3 + i] = (y6 - y7 + 128) >> 8;
      block[4 + i] = (y6 + y7 + 128) >> 8;
      block[5 + i] = (x0 + y5 + 128) >> 8;
      block[6 + i] = (y3 - x4 + 128) >> 8;
      block[7 + i] = (y4 - b7 + 128) >> 8;
    }
  }

  // MpegPlayer.h
  class MpegPlayer {
    constructor(assets, t) {
      this.assets = assets;
      this.t = t;
      this.video = null;
      this.clip = 0;
      this.current = -1;
    }
    show(index) {
      const t = this.t;
      const picture = t.framePictures[index];
      const stream = t.clipStreams[picture[3]];
      if (stream[1] === 0) return false;
      if (!this.video || picture[3] !== this.clip) {
        if (!this.open(picture[3])) return false;
      }
      const first = t.clips[this.clip][0];
      const target = index - first;
      if (target === this.current) return true;
      let key = target;
      while (!t.framePictures[first + key][4]) --key;
      if (this.current < 0 || target < this.current || key > this.current) {
        this.video.seekPicture(t.framePictures[first + key][0]);
        this.current = key - 1;
      }
      while (this.current < target) {
        if (!this.video.decode()) {
          this.current = -1;
          return false;
        }
        ++this.current;
      }
      return true;
    }
    planes() {
      const v = this.video;
      return { y: v.y, cb: v.cb, cr: v.cr, yStride: v.lumaWidth, cStride: v.chromaWidth, width: v.width, height: v.height };
    }
    open(index) {
      const stream = this.t.clipStreams[index];
      this.video = new Video(new Bits(this.assets, stream[0], stream[1]));
      this.clip = index;
      this.current = -1;
      if (!this.video.checkHeader()) {
        this.video = null;
        return false;
      }
      return true;
    }
  }

  // SpriteMask.h
  function hitSprite(assets, t, frameIndex, origin, point, slop) {
    const f = t.frames[frameIndex];
    const width = f[2], height = f[3];
    const x = point.x - origin.x, y = point.y - origin.y;
    const left = x - slop < 0 ? 0 : x - slop;
    const top = y - slop < 0 ? 0 : y - slop;
    const right = x + slop + 1 > width ? width : x + slop + 1;
    const bottom = y + slop + 1 > height ? height : y + slop + 1;
    if (left >= right || top >= bottom) return false;
    const mask = t.framePictures[frameIndex][5];
    const columns = (width / 8) | 0;
    for (let row = (top / 8) | 0; row <= ((bottom - 1) / 8 | 0); ++row) {
      for (let column = (left / 8) | 0; column <= ((right - 1) / 8 | 0); ++column) {
        const index = row * columns + column;
        if (assets[mask + (index >> 3)] & (1 << (index & 7))) return true;
      }
    }
    return false;
  }

  // Interaction.h
  const EVENT = { TouchCharacter: 0, Tap: 1, LongPress: 2, EnterZone: 3, ReenterZone: 4, Release: 5, Complete: 6, LoopEnd: 7 };
  const MOTION = { Ground: 0, Follow: 1, Settle: 2, Fall: 3 };
  const EASING = { Linear: 0, Smoothstep: 1, EaseInQuad: 2 };
  const SIDE = { Any: 0, Left: 1, Right: 2 };
  const ANY_ZONE = 255;
  const ALWAYS = 1000;

  class Interaction {
    constructor(t, coverTest) {
      this.t = t;
      this.coverTest = coverTest;
      const init = t.states[t.initialState];
      this.current = t.initialState;
      this.startedAt = 0;
      this.playbackOffsetUs = 0;
      this.settleDurationUs = Math.trunc(init.settleUs / init.fallSpeed);
      this.groundPosition = { x: t.groundStart[0], y: t.groundStart[1] };
      this.touchStart = { x: 0, y: 0 };
      this.touch = { x: 0, y: 0 };
      this.motionStart = { x: 0, y: 0 };
      this.touchZone = ANY_ZONE;
      this.captured = false;
      this.pressing = false;
      this.pressedAt = 0;
      this.visitedZones = t.zones.map(() => false);
      this.randomState = 0x9e3779b9;
      this.enterCount = 0;
      this.enteredAt = new Uint32Array(t.states.length);
      this.loopsDone = 0;
      this.ended = false;
      this.endedAt = 0;
      this.holdMs = 0;
    }

    begin(now) {
      this.startedAt = now;
      this.resetPlayback();
    }
    seed(value) { this.randomState = (value >>> 0) || 0x9e3779b9; }
    stateIndex() { return this.current; }
    stateName() { return this.state().name; }

    touchDown(point, now) {
      this.touchStart = { ...point };
      this.touch = { ...point };
      this.startTouchZones();
      this.captured = this.dispatch(EVENT.TouchCharacter, ANY_ZONE, now);
      if (!this.captured && (this.handles(EVENT.Tap) || this.handles(EVENT.LongPress))) {
        this.pressing = true;
        this.pressedAt = now;
      }
    }

    touchMove(point, now) {
      const t = this.t;
      if (this.pressing) {
        this.touch = { ...point };
        if (Math.abs(point.x - this.touchStart.x) > t.longPressSlop || Math.abs(point.y - this.touchStart.y) > t.longPressSlop) {
          this.longPress(now);
        }
        return;
      }
      if (!this.captured) return;
      const nextZone = this.zoneAt(point);
      if (nextZone === ANY_ZONE || this.touchZone === ANY_ZONE) this.touchZone = nextZone;
      while (this.captured && this.touchZone !== nextZone) {
        const down = nextZone > this.touchZone;
        this.touchZone = down ? this.touchZone + 1 : this.touchZone - 1;
        this.touch = { x: point.x, y: down ? t.zones[this.touchZone][0] : t.zones[this.touchZone][1] - 1 };
        const returning = this.visitedZones[this.touchZone];
        this.visitedZones[this.touchZone] = true;
        if ((!returning || !this.dispatch(EVENT.ReenterZone, this.touchZone, now)) && down) {
          this.dispatch(EVENT.EnterZone, this.touchZone, now);
        }
      }
      this.touch = { ...point };
    }

    touchUp(now) {
      if (this.pressing) {
        this.pressing = false;
        this.dispatch(EVENT.Tap, ANY_ZONE, now);
        return;
      }
      if (this.captured) this.dispatch(EVENT.Release, this.touchZone, now);
      this.captured = false;
    }

    update(now) {
      const t = this.t;
      if (this.pressing && now - this.pressedAt >= t.longPressMs) this.longPress(now);
      if (this.state().motion === MOTION.Fall) {
        if (this.pose(now).origin.y >= t.screenHeight) this.dispatch(EVENT.Complete, ANY_ZONE, now);
        return;
      }
      const time = this.playbackUs(now);
      const duration = this.clip()[3];
      if (time < duration) return;
      if (this.state().loop) {
        const loopLength = duration - this.loopStartUs();
        const cycles = 1 + (loopLength ? Math.floor((time - duration) / loopLength) : 0);
        if (cycles > this.loopsDone) {
          this.loopsDone = cycles;
          this.dispatch(EVENT.LoopEnd, ANY_ZONE, now);
        }
        return;
      }
      if (!this.ended) {
        this.ended = true;
        this.endedAt = now;
      }
      if (now - this.endedAt >= this.holdMs) this.dispatch(EVENT.Complete, ANY_ZONE, now);
    }

    // { frame: global frame index, origin }
    pose(now) {
      const frame = this.frameAt(this.playbackUs(now));
      const clip = this.clip();
      const anchor = this.position(now);
      const f = this.t.frames[frame];
      return { frame, origin: { x: anchor.x + clip[4] + f[0], y: anchor.y + clip[5] + f[1] } };
    }

    state() { return this.t.states[this.current]; }
    clip() { return this.t.clips[this.state().clip]; }

    handles(event) {
      const s = this.state();
      for (let i = 0; i < s.transitionCount; ++i) if (this.t.transitions[s.firstTransition + i][0] === event) return true;
      return false;
    }

    startTouchZones() {
      this.touchZone = this.zoneAt(this.touch);
      this.visitedZones.fill(false);
      if (this.touchZone !== ANY_ZONE) this.visitedZones[this.touchZone] = true;
    }

    longPress(now) {
      this.pressing = false;
      this.touchStart = { ...this.touch };
      this.startTouchZones();
      this.captured = this.dispatch(EVENT.LongPress, ANY_ZONE, now);
    }

    nextRandom() {
      let x = this.randomState;
      x = (x ^ (x << 13)) >>> 0;
      x = (x ^ (x >>> 17)) >>> 0;
      x = (x ^ (x << 5)) >>> 0;
      return (this.randomState = x);
    }

    resetPlayback() {
      this.loopsDone = 0;
      this.ended = false;
      const low = this.state().holdMinMs, high = this.state().holdMaxMs;
      this.holdMs = high > low ? low + this.nextRandom() % (high - low + 1) : low;
    }

    static clamp(value, low, high) { return value < low ? low : value > high ? high : value; }
    static dragPosition(start, delta, limit) {
      return Interaction.clamp(start + delta, start < 0 ? start : 0, start > limit ? start : limit);
    }

    zoneAt(point) {
      const zones = this.t.zones;
      for (let i = 0; i < zones.length; ++i) if (point.y >= zones[i][0] && point.y < zones[i][1]) return i;
      return ANY_ZONE;
    }

    elapsedUs(now) { return (now - this.startedAt) * 1000; }

    playbackUs(now) {
      const elapsed = this.elapsedUs(now) + this.playbackOffsetUs;
      const nominal = this.state().settleUs;
      if (elapsed < this.settleDurationUs) return Math.floor(elapsed * nominal / this.settleDurationUs);
      const settledElapsed = elapsed - this.settleDurationUs;
      const speed = this.state().afterLandingSpeed;
      const duration = this.clip()[3];
      if (speed === 1.0 || nominal === duration) return nominal + settledElapsed;
      const time = nominal + settledElapsed * speed;
      if (time < duration) return Math.floor(time);
      if (!this.state().loop) return duration;
      const loopStart = this.loopStartUs();
      return loopStart + Math.floor((time - loopStart) % (duration - loopStart));
    }

    loopStartUs() {
      const clip = this.clip();
      return this.t.frames[clip[0] + clip[2]][4];
    }

    frameAt(time) {
      const clip = this.clip();
      const frames = this.t.frames;
      let first = clip[0];
      let end = first + clip[1];
      if (time >= clip[3]) {
        if (!this.state().loop) return end - 1;
        const loopStart = this.loopStartUs();
        time = loopStart + (time - loopStart) % (clip[3] - loopStart);
      }
      while (end - first > 1) {
        const middle = first + ((end - first) >> 1);
        if (frames[middle][4] <= time) first = middle;
        else end = middle;
      }
      return first;
    }

    static easedFraction(easing, fraction) {
      switch (easing) {
        case EASING.EaseInQuad: return Math.trunc(fraction * fraction / 1000);
        case EASING.Smoothstep: return Math.trunc(fraction * fraction * (3000 - 2 * fraction) / 1000000);
        default: return fraction;
      }
    }

    settleTargetY() { return this.t.groundStart[1] + this.state().floorDelta[1] - this.clip()[5]; }

    approachDurationUs() {
      const t = this.t;
      const s = this.state();
      const nominal = s.settleUs;
      const baseSpeed = s.fallSpeed;
      if (s.fallSpeedCount === 0 || nominal === 0) return Math.trunc(nominal / baseSpeed);
      const first = t.frames[this.clip()[0]];
      const contact = t.frames[this.frameAt(nominal)];
      const targetY = this.settleTargetY();
      const dropDistance = targetY + contact[1] + contact[3] - this.motionStart.y - first[1] - first[3];
      const begin = s.firstFallSpeed;
      const last = begin + s.fallSpeedCount - 1;
      let upper = begin;
      while (upper !== last && t.fallSpeeds[upper][0] < dropDistance) ++upper;
      let speed = t.fallSpeeds[upper][1];
      if (upper !== begin && dropDistance < t.fallSpeeds[upper][0]) {
        const lower = t.fallSpeeds[upper - 1];
        const fraction = (dropDistance - lower[0]) / (t.fallSpeeds[upper][0] - lower[0]);
        speed = lower[1] + (t.fallSpeeds[upper][1] - lower[1]) * fraction;
      }
      return Math.trunc(nominal / (baseSpeed * speed)) >>> 0;
    }

    position(now) {
      const t = this.t;
      const s = this.state();
      switch (s.motion) {
        case MOTION.Follow:
          return {
            x: Interaction.dragPosition(this.motionStart.x, this.touch.x - this.touchStart.x, t.screenWidth - 1),
            y: Interaction.dragPosition(this.motionStart.y, this.touch.y - this.touchStart.y,
              Interaction.clamp(t.groundStart[1] + t.dragBottomOffset, 0, t.screenHeight - 1)),
          };
        case MOTION.Settle: {
          const elapsed = this.elapsedUs(now);
          const duration = this.settleDurationUs;
          const targetY = this.settleTargetY();
          if (elapsed >= duration) return { x: this.motionStart.x, y: targetY };
          const fraction = Math.floor(elapsed * 1000 / duration);
          const eased = Interaction.easedFraction(s.easing, fraction);
          return { x: this.motionStart.x, y: this.motionStart.y + Math.trunc((targetY - this.motionStart.y) * eased / 1000) };
        }
        case MOTION.Fall: {
          const elapsedMs = now - this.startedAt;
          return { x: this.motionStart.x, y: this.motionStart.y + Math.floor(s.gravity * elapsedMs * elapsedMs / 2000000) };
        }
        case MOTION.Ground:
          return { ...this.groundPosition };
      }
      return { x: 0, y: 0 };
    }

    dispatch(event, zone, now) {
      const t = this.t;
      const source = this.state();
      const side = this.position(now).x < t.groundStart[0] ? SIDE.Left : SIDE.Right;
      for (let i = 0; i < source.transitionCount; ++i) {
        const rule = t.transitions[source.firstTransition + i];
        if (rule[0] !== event || (rule[1] !== ANY_ZONE && rule[1] !== zone)) continue;
        if (rule[3] !== SIDE.Any && rule[3] !== side) continue;
        if (rule[2] < ALWAYS && this.nextRandom() % ALWAYS >= rule[2]) continue;
        this.enter(this.chooseTarget(source.firstTransition + i, now), now);
        return true;
      }
      return false;
    }

    coversTouch(target, now) {
      const t = this.t;
      const next = t.states[target[0]];
      if (next.motion !== MOTION.Ground) return false;
      const nextClip = t.clips[next.clip];
      const frameIndex = nextClip[0] + (nextClip[1] >> 1);
      const f = t.frames[frameIndex];
      const x = next.recenter ? t.groundStart[0]
        : (this.state().motion === MOTION.Follow ? this.position(now).x : this.groundPosition.x);
      const anchor = { x: x + target[2], y: t.groundStart[1] + target[3] };
      return this.coverTest(frameIndex, { x: anchor.x + nextClip[4] + f[0], y: anchor.y + nextClip[5] + f[1] }, this.touch);
    }

    chooseTarget(ruleIndex, now) {
      const t = this.t;
      const rule = t.transitions[ruleIndex];
      const first = rule[5], count = rule[6];
      if (count === 1) return t.targets[first];
      let allowed = ((1 << count) - 1) >>> 0;
      if (rule[4] && this.coverTest) {
        let clear = 0;
        for (let i = 0; i < count; ++i) if (!this.coversTouch(t.targets[first + i], now)) clear |= 1 << i;
        if (clear) allowed = clear;
      }
      const recentToSkip = count >= 4 ? 2 : 1;
      for (let skipped = 0; skipped < recentToSkip; ++skipped) {
        let latest = 0, latestIndex = 0;
        for (let i = 0; i < count; ++i) {
          const at = this.enteredAt[t.targets[first + i][0]];
          if ((allowed >> i) & 1 && at > latest) { latest = at; latestIndex = i; }
        }
        const without = (allowed & ~(1 << latestIndex)) >>> 0;
        if (latest === 0 || without === 0) break;
        allowed = without;
      }
      let total = 0;
      for (let i = 0; i < count; ++i) total += (allowed >> i) & 1 ? t.targets[first + i][1] : 0;
      let pick = this.nextRandom() % total;
      let chosen = 0;
      for (let i = 0; i < count; ++i) {
        const weight = (allowed >> i) & 1 ? t.targets[first + i][1] : 0;
        if (pick < weight) {
          chosen = i;
          break;
        }
        pick -= weight;
      }
      return t.targets[first + chosen];
    }

    enter(rule, now) {
      const t = this.t;
      const previousMotion = this.state().motion;
      const previousPosition = this.position(now);
      const previousClip = this.state().clip;
      const previousPlaybackUs = this.playbackUs(now);
      this.current = rule[0];
      this.enteredAt[this.current] = ++this.enterCount;
      this.playbackOffsetUs = 0;
      this.startedAt = now;
      this.pressing = false;
      this.resetPlayback();
      const s = this.state();
      this.settleDurationUs = s.settleUs;
      if (s.motion === MOTION.Follow && previousMotion !== MOTION.Follow) {
        this.motionStart = { ...this.touch };
        this.touchStart = { ...this.touch };
      } else if (s.motion === MOTION.Settle) {
        this.motionStart = previousPosition;
        this.groundPosition.x = this.motionStart.x + this.clip()[4] - s.floorDelta[0];
        this.settleDurationUs = this.approachDurationUs();
      } else if (s.motion === MOTION.Fall) {
        this.motionStart = previousPosition;
        this.groundPosition.x = this.motionStart.x;
        this.playbackOffsetUs = s.clip === previousClip ? previousPlaybackUs : 0;
      } else if (s.motion === MOTION.Ground) {
        const x = s.recenter ? t.groundStart[0]
          : (previousMotion === MOTION.Follow ? previousPosition.x : this.groundPosition.x);
        this.groundPosition = { x: x + rule[2], y: t.groundStart[1] + rule[3] };
      }
      if (previousMotion === MOTION.Follow && s.motion !== MOTION.Follow) this.captured = false;
    }
  }

  // The panel: main.cpp's drawPose without a camera picture, i.e. the site QR background with the character composited
  // the way drawPlainBackground does it (YuvToRgb565 below the QR code, Composite.h's keying over it).
  class TemariScreen {
    constructor(assets, tables) {
      const t = tables;
      this.t = t;
      this.assets = assets;
      this.mpeg = new MpegPlayer(assets, t);
      this.width = t.screenWidth;
      this.height = t.screenHeight;
      this.rgba = new Uint8ClampedArray(this.width * this.height * 4);
      this.background = new Uint16Array(this.width * this.height);
      this.panel = new Uint16Array(this.width * this.height);
      const qr = t.siteQr;
      this.qr = { left: (this.width - qr.side) >> 1, top: (this.width - qr.side) >> 1 };
      this.qr.right = this.qr.left + qr.side;
      this.qr.bottom = this.qr.top + qr.side;
      const ink = new Uint8Array(qr.ink.length / 2);
      for (let i = 0; i < ink.length; i++) ink[i] = parseInt(qr.ink.substr(i * 2, 2), 16);
      for (let y = 0; y < this.height; y++) {
        for (let x = 0; x < this.width; x++) {
          let color = t.backgroundColor;
          if (y >= this.qr.top && y < this.qr.bottom && x >= this.qr.left && x < this.qr.right) {
            const column = x - this.qr.left;
            const byte = ink[(y - this.qr.top) * qr.stride + (column >> 1)];
            color = qr.palette[column & 1 ? byte >> 4 : byte & 15];
          }
          this.background[y * this.width + x] = color;
        }
      }
      const bg = t.backgroundColor;
      this.panelBackground = { r: ((bg >> 11) * 255 / 31) | 0, g: (((bg >> 5) & 63) * 255 / 63) | 0, b: ((bg & 31) * 255 / 31) | 0, snap: 24 };
      this.cbRow = new Int16Array(160);
      this.crRow = new Int16Array(160);
      this.interaction = new Interaction(t, (frame, origin, point) => hitSprite(assets, t, frame, origin, point, 0));
      this.displayed = null;
    }

    start(now, seed) {
      this.interaction.seed(seed);
      this.interaction.begin(now);
    }

    hitCharacter(point, slop) {
      const d = this.displayed;
      return !!d && hitSprite(this.assets, this.t, d.frame, d.origin, point, slop);
    }

    // main.cpp loop(): returns true when the panel changed.
    pointer(kind, point, now) {
      const i = this.interaction;
      if (kind === 'down') {
        if (this.hitCharacter(point, this.t.hitSlop)) i.touchDown(point, now);
      } else if (kind === 'move') {
        i.touchMove(point, now);
      } else if (kind === 'up') {
        i.touchUp(now);
      }
    }

    frame(now) {
      this.interaction.update(now);
      const pose = this.interaction.pose(now);
      const d = this.displayed;
      if (d && d.frame === pose.frame && d.origin.x === pose.origin.x && d.origin.y === pose.origin.y) return false;
      this.draw(pose);
      this.displayed = pose;
      return true;
    }

    mixChroma(plane, near, far, width, out) {
      for (let i = 0; i < width; i++) out[i] = 3 * plane[near + i] + plane[far + i];
    }

    draw(pose) {
      const t = this.t, W = this.width, H = this.height;
      const panel = this.panel;
      panel.set(this.background);
      const f = t.frames[pose.frame];
      const pic = t.framePictures[pose.frame];
      const stream = t.clipStreams[pic[3]];
      const canvas = { x: pose.origin.x - f[0] + pic[1], y: pose.origin.y - f[1] + pic[2] };
      const left = Math.max(pose.origin.x, canvas.x, 0), top = Math.max(pose.origin.y, canvas.y, 0);
      const right = Math.min(pose.origin.x + f[2], canvas.x + stream[2], W);
      const bottom = Math.min(pose.origin.y + f[3], canvas.y + stream[3], H);
      if (left < right && top < bottom && this.mpeg.show(pose.frame)) {
        const p = this.mpeg.planes();
        const qr = this.qr;
        for (let bandTop = top; bandTop < bottom; bandTop += 16) {
          const rows = Math.min(16, bottom - bandTop);
          const overQr = Math.max(left, qr.left) < Math.min(right, qr.right) && Math.max(bandTop, qr.top) < Math.min(bandTop + rows, qr.bottom);
          if (overQr) this.composite(p, canvas, left, right, bandTop, rows);
          else this.plain(p, canvas, left, right, bandTop, rows);
        }
      }
      const out = this.rgba;
      for (let i = 0, o = 0; i < W * H; i++, o += 4) {
        const c = panel[i];
        const r = c >> 11, g = (c >> 5) & 63, b = c & 31;
        out[o] = (r << 3) | (r >> 2);
        out[o + 1] = (g << 2) | (g >> 4);
        out[o + 2] = (b << 3) | (b >> 2);
        out[o + 3] = 255;
      }
    }

    // YuvToRgb565.h yuvRowsToRgb565 with the panel background snap and the 4x4 dither (canvas coordinates).
    plain(p, canvas, left, right, top, rows) {
      const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
      const bg = this.panelBackground;
      const background = ((bg.r & 0xf8) << 8) | ((bg.g & 0xfc) << 3) | (bg.b >> 3);
      const chromaWidth = p.width >> 1, chromaHeight = p.height >> 1;
      const cbRow = this.cbRow, crRow = this.crRow;
      for (let screenY = top; screenY < top + rows; screenY++) {
        const row = screenY - canvas.y;
        const j = row >> 1;
        const jn = (row & 1) ? (j + 1 < chromaHeight ? j + 1 : j) : (j > 0 ? j - 1 : 0);
        this.mixChroma(p.cb, j * p.cStride, jn * p.cStride, chromaWidth, cbRow);
        this.mixChroma(p.cr, j * p.cStride, jn * p.cStride, chromaWidth, crRow);
        const luma = row * p.yStride;
        const dither = bayer[row & 3];
        for (let screenX = left; screenX < right; screenX++) {
          const x = screenX - canvas.x;
          const i = x >> 1;
          const ni = (x & 1) ? (i + 1 < chromaWidth ? i + 1 : i) : (i > 0 ? i - 1 : 0);
          const cb = ((3 * cbRow[i] + cbRow[ni] + 8) >> 4) - 128;
          const cr = ((3 * crRow[i] + crRow[ni] + 8) >> 4) - 128;
          const l = ((p.y[luma + x] - 16) * 76309) >> 16;
          const r = l + ((cr * 104597) >> 16);
          const g = l - ((cb * 25674 + cr * 53278) >> 16);
          const b = l + ((cb * 132201) >> 16);
          const distance = Math.abs(r - bg.r) + Math.abs(g - bg.g) + Math.abs(b - bg.b);
          const o = screenY * this.width + screenX;
          if (distance < bg.snap) {
            this.panel[o] = background;
            continue;
          }
          const d = dither[x & 3];
          const r5 = clampByte(r + (d >> 1) - 4) >> 3;
          const g6 = clampByte(g + (d >> 2) - 2) >> 2;
          const b5 = clampByte(b + (d >> 1) - 4) >> 3;
          this.panel[o] = (r5 << 11) | (g6 << 5) | b5;
        }
      }
    }

    // Composite.h drawCharacterRows: green-screen keying over what the panel already shows (the QR code).
    composite(p, canvas, left, right, top, rows) {
      const opaqueExcess = 40, screenExcess = 215;
      const chromaWidth = p.width >> 1, chromaHeight = p.height >> 1;
      const cbRow = this.cbRow, crRow = this.crRow;
      for (let screenY = top; screenY < top + rows; screenY++) {
        const row = screenY - canvas.y;
        const j = row >> 1;
        const jn = (row & 1) ? (j + 1 < chromaHeight ? j + 1 : j) : (j > 0 ? j - 1 : 0);
        this.mixChroma(p.cb, j * p.cStride, jn * p.cStride, chromaWidth, cbRow);
        this.mixChroma(p.cr, j * p.cStride, jn * p.cStride, chromaWidth, crRow);
        const luma = row * p.yStride;
        for (let screenX = left; screenX < right; screenX++) {
          const x = screenX - canvas.x;
          const i = x >> 1;
          const ni = (x & 1) ? (i + 1 < chromaWidth ? i + 1 : i) : (i > 0 ? i - 1 : 0);
          const cb = ((3 * cbRow[i] + cbRow[ni] + 8) >> 4) - 128;
          const cr = ((3 * crRow[i] + crRow[ni] + 8) >> 4) - 128;
          const l = ((p.y[luma + x] - 16) * 76309) >> 16;
          let r = clampByte(l + ((cr * 104597) >> 16));
          let g = clampByte(l - ((cb * 25674 + cr * 53278) >> 16));
          let b = clampByte(l + ((cb * 132201) >> 16));
          const excess = g - (r > b ? r : b);
          if (excess >= screenExcess) continue;
          const o = screenY * this.width + screenX;
          if (excess > opaqueExcess) {
            const under = this.panel[o];
            const share = ((excess - opaqueExcess) * 256 / (screenExcess - opaqueExcess)) | 0;
            g -= excess;
            r = clampByte(r + ((((under >> 11) << 3) * share) >> 8));
            g = clampByte(g + ((((under >> 5 & 63) << 2) * share) >> 8));
            b = clampByte(b + ((((under & 31) << 3) * share) >> 8));
          }
          this.panel[o] = ((r & 0xf8) << 8) | ((g & 0xfc) << 3) | (b >> 3);
        }
      }
    }

    // For the self-test: the frame's character rectangle as the exporter writes it, hashed with FNV-1a.
    frameHash(index) {
      const t = this.t;
      const f = t.frames[index];
      const pic = t.framePictures[index];
      const stream = t.clipStreams[pic[3]];
      let hash = 2166136261;
      const decoded = this.mpeg.show(index);
      const p = decoded ? this.mpeg.planes() : null;
      const add = (byte) => { hash = Math.imul(hash ^ byte, 16777619) >>> 0; };
      const chromaWidth = p ? p.width >> 1 : 0, chromaHeight = p ? p.height >> 1 : 0;
      const cbRow = this.cbRow, crRow = this.crRow;
      for (let y = 0; y < f[3]; y++) {
        const cy = y + f[1] - pic[2];
        const inside = decoded && cy >= 0 && cy < stream[3];
        if (inside) {
          const j = cy >> 1;
          const jn = (cy & 1) ? (j + 1 < chromaHeight ? j + 1 : j) : (j > 0 ? j - 1 : 0);
          this.mixChroma(p.cb, j * p.cStride, jn * p.cStride, chromaWidth, cbRow);
          this.mixChroma(p.cr, j * p.cStride, jn * p.cStride, chromaWidth, crRow);
        }
        for (let x = 0; x < f[2]; x++) {
          const cx = x + f[0] - pic[1];
          if (inside && cx >= 0 && cx < stream[2]) {
            const i = cx >> 1;
            const ni = (cx & 1) ? (i + 1 < chromaWidth ? i + 1 : i) : (i > 0 ? i - 1 : 0);
            const cb = ((3 * cbRow[i] + cbRow[ni] + 8) >> 4) - 128;
            const cr = ((3 * crRow[i] + crRow[ni] + 8) >> 4) - 128;
            const l = ((p.y[cy * p.yStride + cx] - 16) * 76309) >> 16;
            add(clampByte(l + ((cr * 104597) >> 16)));
            add(clampByte(l - ((cb * 25674 + cr * 53278) >> 16)));
            add(clampByte(l + ((cb * 132201) >> 16)));
          } else {
            add(0); add(255); add(0);
          }
        }
      }
      return hash;
    }
  }

  // On the blog the panel shows the site's own paper and grid instead of the firmware's QR code: the character is keyed
  // out of its green everywhere (the firmware keys it only over the QR code) and laid over the paper. The grid is the
  // page's own, 32 px, centred on the panel.
  class SiteScreen extends TemariScreen {
    constructor(assets, tables, signImage) {
      super(assets, tables);
      const rgb565 = (r, g, b) => ((r & 0xf8) << 8) | ((g & 0xfc) << 3) | (b >> 3);
      const paper = rgb565(244, 246, 248);
      const line = rgb565(225, 231, 237);    // the page's grid line, rgba(106, 137, 171, 0.14) over the paper
      for (let y = 0; y < this.height; y++) {
        for (let x = 0; x < this.width; x++) {
          this.background[y * this.width + x] = (x - this.width / 2) % 32 === 0 || (y - this.height / 2) % 32 === 0 ? line : paper;
        }
      }
      const signCanvas = document.createElement("canvas");
      signCanvas.width = 32;
      signCanvas.height = 46;
      const context = signCanvas.getContext("2d");
      context.imageSmoothingQuality = "high";
      context.drawImage(signImage, 102, 119, 242, 345, 0, 0, signCanvas.width, signCanvas.height);
      const sign = context.getImageData(0, 0, signCanvas.width, signCanvas.height).data;
      for (let y = 0; y < signCanvas.height; y++) {
        for (let x = 0; x < signCanvas.width; x++) {
          const offset = (y * signCanvas.width + x) * 4;
          const alpha = sign[offset + 3] / 255;
          if (alpha === 0) continue;
          const index = (y + 8) * this.width + x + 8;
          const under = this.background[index];
          this.background[index] = rgb565(
            Math.round(sign[offset] * alpha + (under >> 11) * 255 / 31 * (1 - alpha)),
            Math.round(sign[offset + 1] * alpha + ((under >> 5) & 63) * 255 / 63 * (1 - alpha)),
            Math.round(sign[offset + 2] * alpha + (under & 31) * 255 / 31 * (1 - alpha))
          );
        }
      }
    }

    plain(planes, canvas, left, right, top, rows) {
      this.composite(planes, canvas, left, right, top, rows);
    }
  }

  // --- vectors, quaternions and column-major matrices, on plain arrays ------------------------------------------------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const addScaled = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = (a) => Math.hypot(a[0], a[1], a[2]);
  const normalize = (a) => scale(a, 1 / (length(a) || 1));
  const conjugate = (q) => [-q[0], -q[1], -q[2], q[3]];
  const qmul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
  ];
  const rotate = (q, v) => {
    const t = scale(cross(q, v), 2);
    return add(add(v, scale(t, q[3])), cross(q, t));
  };
  const qnormalize = (q) => {
    const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
  };
  const axisAngle = (axis, angle) => {
    const s = Math.sin(angle / 2);
    return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)];
  };
  // the rotation taking unit vector a to unit vector b
  const between = (a, b) => {
    const d = dot(a, b);
    if (d < -0.999999) {
      const axis = normalize(Math.abs(a[0]) < 0.9 ? cross([1, 0, 0], a) : cross([0, 1, 0], a));
      return [axis[0], axis[1], axis[2], 0];
    }
    const c = cross(a, b);
    return qnormalize([c[0], c[1], c[2], 1 + d]);
  };
  const fromBasis = (x, y, z) => {   // rotation whose columns are x, y, z
    const trace = x[0] + y[1] + z[2];
    let q;
    if (trace > 0) {
      const s = 0.5 / Math.sqrt(trace + 1);
      q = [(y[2] - z[1]) * s, (z[0] - x[2]) * s, (x[1] - y[0]) * s, 0.25 / s];
    } else if (x[0] > y[1] && x[0] > z[2]) {
      const s = 2 * Math.sqrt(1 + x[0] - y[1] - z[2]);
      q = [0.25 * s, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s];
    } else if (y[1] > z[2]) {
      const s = 2 * Math.sqrt(1 + y[1] - x[0] - z[2]);
      q = [(y[0] + x[1]) / s, 0.25 * s, (z[1] + y[2]) / s, (z[0] - x[2]) / s];
    } else {
      const s = 2 * Math.sqrt(1 + z[2] - x[0] - y[1]);
      q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, 0.25 * s, (x[1] - y[0]) / s];
    }
    return qnormalize(q);
  };
  const transform = (q, t) => {      // rotation then translation, as a column-major 4x4
    const [x, y, z, w] = q;
    return new Float32Array([
      1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
      2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
      2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0,
      t[0], t[1], t[2], 1
    ]);
  };
  const multiply = (a, b) => {
    const out = new Float32Array(16);
    for (let column = 0; column < 4; column++) {
      for (let row = 0; row < 4; row++) {
        let sum = 0;
        for (let k = 0; k < 4; k++) sum += a[k * 4 + row] * b[column * 4 + k];
        out[column * 4 + row] = sum;
      }
    }
    return out;
  };
  const lookAt = (eye, target, up) => {
    const z = normalize(sub(eye, target));
    const x = normalize(cross(up, z));
    const y = cross(z, x);
    return new Float32Array([
      x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
      -dot(x, eye), -dot(y, eye), -dot(z, eye), 1
    ]);
  };
  const perspective = (fovY, aspect, near, far) => {
    const f = 1 / Math.tan(fovY / 2);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1,
      0, 0, 2 * far * near / (near - far), 0]);
  };
  const orthographic = (left, right, bottom, top, near, far) => new Float32Array([
    2 / (right - left), 0, 0, 0, 0, 2 / (top - bottom), 0, 0, 0, 0, -2 / (far - near), 0,
    -(right + left) / (right - left), -(top + bottom) / (top - bottom), -(far + near) / (far - near), 1
  ]);
  const invert = (m) => {
    const inv = new Float32Array(16);
    inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
    inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
    inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
    inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
    inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
    inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
    inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
    inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
    inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
    inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
    inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
    inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
    inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
    inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
    inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
    inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];
    const det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
    for (let i = 0; i < 16; i++) inv[i] /= det;
    return inv;
  };

  // --- the keychain: the board is a rigid body hanging by its top-left mounting hole ----------------------------------
  const GRAVITY = [0, -6.5, 0];   // a little under real gravity: a slower, floatier sway
  const STEP = 1 / 240;

  class HangingBoard {
    constructor(holeLocal, anchor, hangY) {
      this.holeLocal = holeLocal;
      this.anchor = anchor;
      this.mass = 0.05;
      const [w, l, t] = [0.05, 0.086, 0.01];
      this.inertiaInv = [12 / (this.mass * (l * l + t * t)), 12 / (this.mass * (w * w + t * t)), 12 / (this.mass * (w * w + l * l))];
      this.position = [0, 0, 0];
      this.rotation = [0, 0, 0, 1];
      this.velocity = [0, 0, 0];
      this.spin = [0, 0, 0];
      this.time = 0;
      this.accumulator = 0;
      this.grab = undefined;
      this.ringRadius = 0.0052;
      this.linkLength = 0.0046;
      // a long chain running up out of view: the board hangs a fixed distance below the anchor
      this.linkCount = Math.max(4, Math.round((anchor[1] - hangY - 2 * this.ringRadius) / this.linkLength));
      this.rope = 2 * this.ringRadius + this.linkCount * this.linkLength;
      this.position = sub(sub(anchor, [0, this.rope, 0]), holeLocal);
      for (let i = 0; i < 240 * 8; i++) this.step(STEP, 6);   // let it find its rest pose
      this.velocity = [0, 0, 0];
      this.spin = [0, 0, 0];
    }

    hole() {
      return add(rotate(this.rotation, this.holeLocal), this.position);
    }

    toLocal(point) {
      return rotate(conjugate(this.rotation), sub(point, this.position));
    }

    toWorld(point) {
      return add(rotate(this.rotation, point), this.position);
    }

    inverseInertia(vector) {
      const local = rotate(conjugate(this.rotation), vector);
      return rotate(this.rotation, [local[0] * this.inertiaInv[0], local[1] * this.inertiaInv[1], local[2] * this.inertiaInv[2]]);
    }

    impulse(point, impulse) {
      this.velocity = addScaled(this.velocity, impulse, 1 / this.mass);
      this.spin = add(this.spin, this.inverseInertia(cross(sub(point, this.position), impulse)));
    }

    pointVelocity(point) {
      return add(this.velocity, cross(this.spin, sub(point, this.position)));
    }

    step(dt, extraDamping = 0) {
      this.time += dt;
      // gravity, the barest drift of indoor air, heavy air drag: swings die out within a few seconds
      this.velocity = addScaled(this.velocity, GRAVITY, dt);
      const breeze = [Math.sin(this.time * 0.23) * 0.00012, 0, Math.sin(this.time * 0.17 + 1.3) * 0.00015];
      this.impulse(add(this.position, [0, 0.03, 0]), scale(breeze, dt));
      this.velocity = scale(this.velocity, Math.max(0, 1 - (2 + extraDamping) * dt));
      this.spin = scale(this.spin, Math.max(0, 1 - (3.5 + extraDamping) * dt));
      // the ring and the chain resist twisting a little: hanging from one point, the board would otherwise come to
      // rest turned any way at all; left alone it turns back to face the front
      const normal = rotate(this.rotation, [0, 0, 1]);
      const twist = Math.atan2(normal[0], normal[2]);
      this.spin[1] += (-4 * twist - 1.5 * this.spin[1]) * dt;
      // the hand: a soft, damped spring from the grabbed point to the pointer
      if (this.grab) {
        const p = this.toWorld(this.grab.local);
        let force = addScaled(scale(sub(this.grab.target, p), 9), this.pointVelocity(p), -0.9);
        const size = length(force);
        if (size > 0.7) force = scale(force, 0.7 / size);
        this.impulse(p, scale(force, dt));
      }
      // rope: the hole never gets further than the keychain's length from the anchor
      for (let i = 0; i < 4; i++) {
        const h = this.hole();
        const offset = sub(h, this.anchor);
        const distance = length(offset);
        const stretch = distance - this.rope;
        if (stretch <= 0) break;
        const n = scale(offset, 1 / distance);
        const r = sub(h, this.position);
        const k = 1 / this.mass + dot(cross(this.inverseInertia(cross(r, n)), r), n);
        const lambda = -(dot(this.pointVelocity(h), n) + (0.25 / dt) * stretch) / k;
        if (lambda < 0) this.impulse(h, scale(n, lambda));
      }
      this.position = addScaled(this.position, this.velocity, dt);
      const w = this.spin;
      const turn = qmul([w[0] * dt * 0.5, w[1] * dt * 0.5, w[2] * dt * 0.5, 0], this.rotation);
      this.rotation = qnormalize(this.rotation.map((value, i) => value + turn[i]));
    }

    update(seconds) {
      this.accumulator = Math.min(this.accumulator + seconds, 0.1);
      while (this.accumulator >= STEP) {
        this.step(STEP);
        this.accumulator -= STEP;
      }
    }

    get settled() {
      return !this.grab && length(this.velocity) < 0.0004 && length(this.spin) < 0.01;
    }

    // the split ring and the chain links, as rotation + position
    links() {
      const h = this.hole();
      const normal = rotate(this.rotation, [0, 0, 1]);
      // the ring hangs along the pull of the chain, towards the anchor
      const up = normalize(sub(this.anchor, h));
      const side = normalize(addScaled(normal, up, -dot(normal, up)));
      const axis = normalize(cross(up, side));
      const ring = { rotation: fromBasis(up, side, axis), position: addScaled(h, up, this.ringRadius) };
      const ringTop = addScaled(h, up, 2 * this.ringRadius);
      // straight from the ring to the anchor while it carries the board, sagging in a gentle arc (out in front of the
      // board, never through it) when the board is pushed up and the chain goes slack
      const span = sub(this.anchor, ringTop);
      const distance = length(span);
      const full = this.linkCount * this.linkLength;
      const sag = distance < full ? Math.sqrt((3 * distance * (full - distance)) / 8) : 0;
      let down = addScaled(normal, span, -dot(normal, span) / (distance * distance));
      down = length(down) < 1e-4 ? [0, 0, 1] : normalize(down);
      const points = [];
      for (let i = 0; i <= this.linkCount; i++) {
        const t = i / this.linkCount;
        points.push(addScaled(addScaled(ringTop, span, t), down, sag * 4 * t * (1 - t)));
      }
      const links = [];
      for (let i = 0; i < this.linkCount; i++) {
        const direction = normalize(sub(points[i + 1], points[i]));
        let rotation = between([1, 0, 0], direction);
        if (i % 2) rotation = qmul(axisAngle(direction, Math.PI / 2), rotation);
        links.push({ rotation, position: scale(add(points[i], points[i + 1]), 0.5) });
      }
      return { ring, links };
    }

    startGrab(point) {
      this.grab = { local: this.toLocal(point), target: point };
    }

    moveGrab(point) {
      if (this.grab) this.grab.target = point;
    }

    endGrab() {
      this.grab = undefined;
    }
  }

  // --- small helpers -------------------------------------------------------------------------------------------------
  const decodeBase64 = (text) => typeof Uint8Array.fromBase64 === "function"
    ? Uint8Array.fromBase64(text)
    : Uint8Array.from(atob(text), (character) => character.charCodeAt(0));
  const gunzip = (bytes) => new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const bitmap = (bytes, type) => createImageBitmap(new Blob([bytes], { type }),
    { imageOrientation: "none", premultiplyAlpha: "none", colorSpaceConversion: "none" });

  function random(seed) {     // mulberry32: the same surface on every load
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // the mesh as make_tile.py writes it: per primitive, quantised positions, octahedral normals and UVs as delta-coded
  // byte planes, and indices as "next new vertex" (0) or how far back an earlier one is, in varints
  function decodeMesh(buffer, primitives) {
    const bytes = new Uint8Array(buffer);
    const vertexCount = primitives.reduce((sum, p) => sum + p.vertices, 0);
    const indexCount = primitives.reduce((sum, p) => sum + p.indices, 0);
    const positions = new Uint16Array(vertexCount * 3);
    const normals = new Int8Array(vertexCount * 2);
    const uv0 = new Uint16Array(vertexCount * 2);
    const uv1 = new Uint16Array(vertexCount * 2);
    const indices = new Uint32Array(indexCount);
    let cursor = 0;
    const planes = (out, base, count, components) => {
      const size = count * components;
      for (let c = 0; c < components; c++) {
        let value = 0;
        for (let i = 0; i < count; i++) {
          const z = bytes[cursor + c * count + i] | (bytes[cursor + size + c * count + i] << 8);
          value = (value + ((z >>> 1) ^ -(z & 1))) & 0xffff;
          out[(base + i) * components + c] = value;
        }
      }
      cursor += size * 2;
    };
    let base = 0;
    for (const p of primitives) {
      planes(positions, base, p.vertices, 3);
      base += p.vertices;
    }
    base = 0;
    for (const p of primitives) {
      normals.set(new Int8Array(buffer, cursor, p.vertices * 2), base * 2);
      cursor += p.vertices * 2;
      base += p.vertices;
    }
    for (const [flag, out] of [["uv0", uv0], ["uv1", uv1]]) {
      base = 0;
      for (const p of primitives) {
        if (p[flag]) planes(out, base, p.vertices, 2);
        base += p.vertices;
      }
    }
    base = 0;
    let at = 0;
    for (const p of primitives) {
      p.first = at;
      let next = 0;
      for (let k = 0; k < p.indices; k++) {
        let code = 0, shift = 0, byte;
        do {
          byte = bytes[cursor++];
          code |= (byte & 0x7f) << shift;
          shift += 7;
        } while (byte & 0x80);
        indices[at++] = base + (code === 0 ? next++ : next - code);
      }
      base += p.vertices;
    }
    if (cursor !== bytes.length) throw new Error("Don't poke me のメッシュの長さが一致しません。");
    return { positions, normals, uv0, uv1, indices };
  }

  // a torus around Z (three.js TorusGeometry's layout), stretched along X by stretch
  function torus(radius, tube, radialSegments, tubularSegments, stretch = 1) {
    const positions = [], normals = [], indices = [];
    const octahedral = (n) => {
      const s = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]);
      let x = n[0] / s, y = n[1] / s;
      if (n[2] < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)];
      return [x, y];
    };
    for (let j = 0; j <= radialSegments; j++) {
      for (let i = 0; i <= tubularSegments; i++) {
        const u = i / tubularSegments * Math.PI * 2, v = j / radialSegments * Math.PI * 2;
        const point = [(radius + tube * Math.cos(v)) * Math.cos(u), (radius + tube * Math.cos(v)) * Math.sin(u), tube * Math.sin(v)];
        const normal = normalize(sub(point, [radius * Math.cos(u), radius * Math.sin(u), 0]));
        positions.push(point[0] * stretch, point[1], point[2]);
        normals.push(...octahedral(normalize([normal[0] / stretch, normal[1], normal[2]])));
      }
    }
    for (let j = 1; j <= radialSegments; j++) {
      for (let i = 1; i <= tubularSegments; i++) {
        const a = (tubularSegments + 1) * j + i - 1, b = (tubularSegments + 1) * (j - 1) + i - 1;
        const c = (tubularSegments + 1) * (j - 1) + i, d = (tubularSegments + 1) * j + i;
        indices.push(a, b, d, b, c, d);
      }
    }
    return { positions: new Float32Array(positions), normals: new Float32Array(normals), indices: new Uint32Array(indices) };
  }

  // micro-surface tiles (one tile is about 10 mm of board): orange peel in lacquer, uneven sheen, fine scratches in metal
  const DETAIL_TILE = 512;
  const DETAIL_REPEAT = 24;

  function fbm(size, octaves, cellsAtFirst, next) {
    const out = new Float32Array(size * size);
    let amplitude = 1, total = 0;
    for (let o = 0, cells = cellsAtFirst; o < octaves; o++, cells *= 2, amplitude *= 0.5) {
      const grid = Float32Array.from({ length: cells * cells }, next);
      const step = size / cells;
      for (let y = 0; y < size; y++) {
        const gy = y / step, y0 = Math.floor(gy), fy = gy - y0, sy = fy * fy * (3 - 2 * fy);
        const r0 = (y0 % cells) * cells, r1 = ((y0 + 1) % cells) * cells;
        for (let x = 0; x < size; x++) {
          const gx = x / step, x0 = Math.floor(gx), fx = gx - x0, sx = fx * fx * (3 - 2 * fx);
          const c0 = x0 % cells, c1 = (x0 + 1) % cells;
          const top = grid[r0 + c0] + (grid[r0 + c1] - grid[r0 + c0]) * sx;
          const bottom = grid[r1 + c0] + (grid[r1 + c1] - grid[r1 + c0]) * sx;
          out[y * size + x] += amplitude * (top + (bottom - top) * sy);
        }
      }
      total += amplitude;
    }
    for (let i = 0; i < out.length; i++) out[i] /= total;
    return out;
  }

  function detailImages() {
    const next = random(20261215);
    const peel = fbm(DETAIL_TILE, 4, 16, next);
    const sheen = fbm(DETAIL_TILE, 5, 4, next);
    const size = DETAIL_TILE;
    const normal = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const h = (xx, yy) => peel[((yy + size) % size) * size + ((xx + size) % size)];
        const dx = (h(x + 1, y) - h(x - 1, y)) * 6, dy = (h(x, y + 1) - h(x, y - 1)) * 6;
        const inverse = 1 / Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
        normal[i] = (-dx * inverse * 0.5 + 0.5) * 255;
        normal[i + 1] = (-dy * inverse * 0.5 + 0.5) * 255;
        normal[i + 2] = (inverse * 0.5 + 0.5) * 255;
        normal[i + 3] = 255;
      }
    }
    const roughness = (low, high, scratches) => {
      const tile = document.createElement("canvas");
      tile.width = tile.height = size;
      const context = tile.getContext("2d");
      const image = context.createImageData(size, size);
      for (let i = 0; i < sheen.length; i++) {
        image.data[i * 4] = image.data[i * 4 + 1] = image.data[i * 4 + 2] = (low + (high - low) * sheen[i]) * 255;
        image.data[i * 4 + 3] = 255;
      }
      context.putImageData(image, 0, 0);
      context.lineCap = "round";
      for (let k = 0; k < scratches; k++) {   // thin, mostly parallel strokes, wrapped so the tile stays seamless
        const x = next() * size, y = next() * size, reach = 20 + next() * 160;
        const angle = (next() < 0.7 ? 0.35 : next() * Math.PI) + (next() - 0.5) * 0.25;
        const shade = next() < 0.5 ? 255 : 120;
        context.strokeStyle = `rgba(${shade},${shade},${shade},${0.25 + next() * 0.35})`;
        context.lineWidth = 0.5 + next() * 0.8;
        for (const ox of [-size, 0, size]) {
          for (const oy of [-size, 0, size]) {
            context.beginPath();
            context.moveTo(x + ox, y + oy);
            context.lineTo(x + ox + Math.cos(angle) * reach, y + oy + Math.sin(angle) * reach);
            context.stroke();
          }
        }
      }
      return tile;
    };
    return { normal, satin: roughness(0.8, 1, 0), scratched: roughness(0.85, 1, 140) };
  }

  // --- shaders -------------------------------------------------------------------------------------------------------
  const sceneVertex = `#version 300 es
  layout(location = 0) in vec3 position;
  layout(location = 1) in vec2 octNormal;
  layout(location = 2) in vec2 uv0;
  layout(location = 3) in vec2 uv1;
  uniform mat4 model;
  uniform mat4 viewProjection;
  uniform mat4 shadowMatrix;
  uniform vec3 positionOffset;
  uniform vec3 positionScale;
  out vec3 vWorld;
  out vec3 vNormal;
  out vec2 vUv0;
  out vec2 vUv1;
  out vec4 vShadow;

  vec3 decodeNormal(vec2 e) {
    vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y));
    if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0);
    return normalize(n);
  }

  void main() {
    vec4 world = model * vec4(positionOffset + position * positionScale, 1.0);
    vNormal = mat3(model) * decodeNormal(octNormal);
    vWorld = world.xyz;
    vUv0 = uv0;
    vUv1 = uv1;
    vShadow = shadowMatrix * vec4(world.xyz + normalize(vNormal) * 0.0006, 1.0);
    gl_Position = viewProjection * world;
  }`;

  const shadowFragment = `#version 300 es
  precision mediump float;
  void main() {}`;

  const common = `
  const float PI = 3.141592653589793;
  uniform highp sampler2DArray environment;
  uniform float environmentRoughness[7];
  uniform float exposure;

  vec2 equirect(vec3 d) {
    return vec2(atan(d.z, d.x) * 0.15915494 + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) * 0.31830989);
  }

  // the room, filtered for a GGX lobe of this roughness (make_tile.py prefilter_env)
  vec3 radiance(vec3 d, float roughness) {
    vec2 uv = equirect(d);
    if (roughness <= environmentRoughness[0]) return texture(environment, vec3(uv, 0.0)).rgb;
    for (int i = 0; i < 6; i++) {
      if (roughness <= environmentRoughness[i + 1]) {
        float t = (roughness - environmentRoughness[i]) / (environmentRoughness[i + 1] - environmentRoughness[i]);
        return mix(texture(environment, vec3(uv, float(i))).rgb, texture(environment, vec3(uv, float(i + 1))).rgb, t);
      }
    }
    return texture(environment, vec3(uv, 6.0)).rgb;
  }

  // Khronos PBR Neutral, then sRGB (the room only lights the board and shows in its reflections; behind it is the page)
  vec3 present(vec3 color) {
    color *= exposure;
    const float start = 0.8 - 0.04;
    const float desaturation = 0.15;
    float x = min(color.r, min(color.g, color.b));
    float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
    color -= offset;
    float peak = max(color.r, max(color.g, color.b));
    if (peak >= start) {
      float d = 1.0 - start;
      float newPeak = 1.0 - d * d / (peak + d - start);
      color *= newPeak / peak;
      float g = 1.0 - 1.0 / (desaturation * (peak - newPeak) + 1.0);
      color = mix(color, vec3(newPeak), g);
    }
    color = clamp(color, 0.0, 1.0);
    return mix(color * 12.92, 1.055 * pow(color, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, color));
  }`;

  const sceneFragment = `#version 300 es
  precision highp float;
  precision highp sampler2DShadow;
  in vec3 vWorld;
  in vec3 vNormal;
  in vec2 vUv0;
  in vec2 vUv1;
  in vec4 vShadow;
  uniform vec3 cameraPosition;
  uniform vec3 keyDirection;
  uniform vec3 keyColor;
  uniform sampler2DShadow shadowMap;
  uniform float shadowTexel;
  uniform sampler2D occlusion;
  uniform sampler2D colorMap;
  uniform sampler2D screenMap;
  uniform sampler2D detailNormal;
  uniform sampler2D detailSatin;
  uniform sampler2D detailScratched;
  uniform vec3 baseColor;
  uniform float opacity;
  uniform float metalness;
  uniform float roughness;
  uniform float clearcoat;
  uniform float clearcoatRoughness;
  uniform vec3 emissive;
  uniform float specular;
  uniform float environmentIntensity;
  uniform int detail;
  uniform bool useColorMap;
  uniform bool useScreen;
  uniform bool useOcclusion;
  out vec4 outColor;
  ${common}

  float D_GGX(float alpha, float NdH) {
    float a2 = alpha * alpha;
    float d = NdH * NdH * (a2 - 1.0) + 1.0;
    return a2 / (PI * d * d);
  }

  float V_GGX(float alpha, float NdL, float NdV) {
    float a2 = alpha * alpha;
    float gv = NdL * sqrt(a2 + (1.0 - a2) * NdV * NdV);
    float gl = NdV * sqrt(a2 + (1.0 - a2) * NdL * NdL);
    return 0.5 / max(gv + gl, 1e-6);
  }

  vec3 F_Schlick(vec3 f0, float cosine) {
    return f0 + (1.0 - f0) * pow(1.0 - cosine, 5.0);
  }

  vec2 DFG(float NdV, float roughness) {
    const vec4 c0 = vec4(-1.0, -0.0275, -0.572, 0.022);
    const vec4 c1 = vec4(1.0, 0.0425, 1.04, -0.04);
    vec4 r = roughness * c0 + c1;
    float a004 = min(r.x * r.x, exp2(-9.28 * NdV)) * r.x + r.y;
    return vec2(-1.04, 1.04) * a004 + r.zw;
  }

  vec3 specularLight(vec3 N, vec3 V, vec3 L, vec3 f0, float alpha) {
    vec3 H = normalize(L + V);
    float NdL = clamp(dot(N, L), 0.0, 1.0);
    float NdV = clamp(dot(N, V), 1e-4, 1.0);
    return F_Schlick(f0, clamp(dot(V, H), 0.0, 1.0)) * V_GGX(alpha, NdL, NdV) * D_GGX(alpha, clamp(dot(N, H), 0.0, 1.0));
  }

  // the micro-surface normal, with the tangent frame taken from screen-space derivatives
  vec3 perturb(vec3 N, vec3 mapNormal, vec2 uv) {
    vec3 q0 = dFdx(vWorld), q1 = dFdy(vWorld);
    vec2 st0 = dFdx(uv), st1 = dFdy(uv);
    vec3 q1perp = cross(q1, N), q0perp = cross(N, q0);
    vec3 T = q1perp * st0.x + q0perp * st1.x;
    vec3 B = q1perp * st0.y + q0perp * st1.y;
    float det = max(dot(T, T), dot(B, B));
    float s = det == 0.0 ? 0.0 : inversesqrt(det);
    return normalize(T * (mapNormal.x * s) + B * (mapNormal.y * s) + N * mapNormal.z);
  }

  float shadow() {
    vec3 p = vShadow.xyz / vShadow.w;
    if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
    p.z -= 0.0004;
    float sum = 0.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) sum += texture(shadowMap, vec3(p.xy + vec2(x, y) * shadowTexel, p.z));
    }
    return sum / 9.0;
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 coatNormal = N;
    float rough = roughness;
    if (detail > 0) {
      vec2 t = vUv1 * ${DETAIL_REPEAT.toFixed(1)};
      vec3 m = texture(detailNormal, t).xyz * 2.0 - 1.0;
      float strength = detail == 1 ? 0.18 : detail == 2 ? 0.06 : 0.1;
      vec3 geometric = N;
      N = perturb(geometric, vec3(m.xy * strength, m.z), t);
      rough *= (detail == 2 ? texture(detailScratched, t) : texture(detailSatin, t)).g;
      if (clearcoat > 0.0) coatNormal = perturb(geometric, vec3(m.xy * (detail == 1 ? 0.3 : 0.12), m.z), t);
    }
    rough = clamp(rough, 0.0525, 1.0);
    vec3 albedo = baseColor * (useColorMap ? texture(colorMap, vUv0).rgb : vec3(1.0));
    vec3 diffuseColor = albedo * (1.0 - metalness);
    vec3 f0 = mix(vec3(0.04 * specular), albedo, metalness);
    float ao = useOcclusion ? texture(occlusion, vUv1).r : 1.0;
    float NdV = clamp(dot(N, V), 1e-4, 1.0);

    // the window: one key light, with the shadows of the parts, the frame and the chain
    vec3 light = keyColor * clamp(dot(N, keyDirection), 0.0, 1.0) * shadow();
    vec3 color = light * (diffuseColor / PI + specularLight(N, V, keyDirection, f0, rough * rough));

    // the room
    vec3 irradiance = texture(environment, vec3(equirect(N), 7.0)).rgb * environmentIntensity;
    vec3 reflected = radiance(reflect(-V, N), rough) * environmentIntensity;
    vec2 fab = DFG(NdV, rough);
    vec3 single = f0 * fab.x + fab.y;
    float Ess = fab.x + fab.y;
    vec3 Favg = f0 + (1.0 - f0) * 0.047619;
    vec3 multi = (1.0 - Ess) * single * Favg / (1.0 - (1.0 - Ess) * Favg);
    float specularOcclusion = clamp(pow(NdV + ao, exp2(-16.0 * rough - 1.0)) - 1.0 + ao, 0.0, 1.0);
    color += diffuseColor * (1.0 - (single + multi)) * irradiance * ao;
    color += (reflected * single + multi * irradiance) * specularOcclusion;

    // a thin lacquer over it
    if (clearcoat > 0.0) {
      float coatRough = clamp(clearcoatRoughness, 0.0525, 1.0);
      float coatNdV = clamp(dot(coatNormal, V), 1e-4, 1.0);
      float Fc = F_Schlick(vec3(0.04), coatNdV).x;
      vec2 coatFab = DFG(coatNdV, coatRough);
      vec3 coatLight = keyColor * clamp(dot(coatNormal, keyDirection), 0.0, 1.0) * shadow()
        * specularLight(coatNormal, V, keyDirection, vec3(0.04), coatRough * coatRough);
      vec3 coatRoom = radiance(reflect(-V, coatNormal), coatRough) * environmentIntensity * (0.04 * coatFab.x + coatFab.y) * ao;
      color = color * (1.0 - clearcoat * Fc) + (coatLight + coatRoom) * clearcoat;
    }

    color += emissive * (useScreen ? texture(screenMap, vUv0).rgb : vec3(1.0));
    outColor = vec4(present(color), opacity);
  }`;

  // --- the view ------------------------------------------------------------------------------------------------------
  const ANCHOR = [-0.012, 0.27, 0];
  const HANG_Y = 0.07;
  const KEY_COLOR = [1.4, 1.4 * 0.922, 1.4 * 0.823];   // 0xfff6ea at 1.4
  const FOV = 30 * Math.PI / 180;
  // the view: square on to the board where it comes to rest; it turns about the vertical and moves in and out
  const TARGET = [-0.012, 0.031, 0];
  const PITCH = 0.016;
  const view = { yaw: 0, distance: 0.23 };   // close: the board's tilted corners run a little out of the frame
  const goal = { ...view };
  const FIRMWARE_SEED = 20261215;

  let gl;
  let data;
  let programs;
  let board;
  let chain;
  let textures;
  let shadow;
  let hanging;
  let panel;
  let screenImage;
  let screenQuad;
  let bounds;
  let ready = false;
  let loading;
  let animationFrame = 0;
  let lastFrameAt = 0;
  let clock = 0;               // the firmware's milliseconds: they run only while the board is drawn
  let isHovered = false;
  let isTouchActive = false;
  let isVisible = true;
  let touchStart;
  let mode;                    // { kind: "touch" | "grab" | "turn" | "pinch", id, ... }
  const touches = new Map();   // touch pointers on the tile, for pinching
  const pointerEvents = [];

  function compile(vertex, fragment) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    const uniforms = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const name = gl.getActiveUniform(program, i).name.replace(/\[0\]$/, "");
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    return { program, uniforms };
  }

  function texture2D(source, { internal, format = gl.RGBA, type = gl.UNSIGNED_BYTE, width, height, repeat = false, mipmap = true }) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (width) gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, height, 0, format, type, source);
    else gl.texImage2D(gl.TEXTURE_2D, 0, internal, format, type, source);
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mipmap) {
      gl.generateMipmap(gl.TEXTURE_2D);
      const anisotropy = gl.getExtension("EXT_texture_filter_anisotropic");
      if (anisotropy) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
    return texture;
  }

  function vertexArray(arrays, layouts) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    layouts.forEach(([array, size, type, normalized], location) => {
      if (!array) return;
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, array, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, type, normalized, 0, 0);
    });
    const indices = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, arrays.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return vao;
  }

  async function initialize(payload) {
    const scene = payload.scene;
    const [meshBuffer, environmentBuffer, occlusionImage, colorImage, signImage] = await Promise.all([
      gunzip(decodeBase64(payload.mesh)),
      gunzip(decodeBase64(payload.env)),
      bitmap(decodeBase64(payload.ao), "image/jpeg"),
      bitmap(decodeBase64(payload.pcb), "image/png"),
      bitmap(decodeBase64(payload.sign), "image/png")
    ]);
    const mesh = decodeMesh(meshBuffer, scene.primitives);
    const firmware = decodeBase64(payload.firmware);

    gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, stencil: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL 2に対応したブラウザで開いてください。");
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    programs = {
      scene: compile(sceneVertex, sceneFragment),
      shadow: compile(sceneVertex, shadowFragment)
    };

    // the board: one buffer, one draw per material
    const q = scene.quant;
    board = {
      vao: vertexArray(mesh, [
        [mesh.positions, 3, gl.UNSIGNED_SHORT, true],
        [mesh.normals, 2, gl.BYTE, true],
        [mesh.uv0, 2, gl.UNSIGNED_SHORT, true],
        [mesh.uv1, 2, gl.UNSIGNED_SHORT, true]
      ]),
      offset: q.min,
      scale: q.scale.map((s) => s * 65535),
      draws: scene.primitives.map((p) => ({ ...p, look: scene.materials[p.material] }))
    };
    // opaque first, printed layers over them, the translucent flex cable last
    board.draws.sort((a, b) => (a.look.alpha < 1) - (b.look.alpha < 1) || a.look.decal - b.look.decal);
    let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < mesh.positions.length; i += 3) {
      for (let c = 0; c < 3; c++) {
        const v = board.offset[c] + mesh.positions[i + c] / 65535 * board.scale[c];
        lo[c] = Math.min(lo[c], v);
        hi[c] = Math.max(hi[c], v);
      }
    }
    bounds = { lo, hi };
    const screenDraw = board.draws.find((p) => p.material === "screen");
    screenQuad = [];
    for (let k = 0; k < screenDraw.indices; k++) {
      const v = mesh.indices[screenDraw.first + k];
      screenQuad.push({
        position: [0, 1, 2].map((c) => board.offset[c] + mesh.positions[v * 3 + c] / 65535 * board.scale[c]),
        uv: [mesh.uv0[v * 2] / 65535, mesh.uv0[v * 2 + 1] / 65535]
      });
    }

    // the keychain: a split ring through the hole, a chain, the big key ring up out of view
    const metal = { baseColor: [0.485, 0.497, 0.521], alpha: 1, metalness: 1, roughness: 0.38, clearcoat: 0,
      clearcoatRoughness: 0, emissive: [0, 0, 0], specular: 1, envIntensity: 1, detail: 0 };
    const torusArray = (t) => ({
      vao: vertexArray(t, [[t.positions, 3, gl.FLOAT, false], [t.normals, 2, gl.FLOAT, false]]),
      count: t.indices.length
    });
    chain = {
      split: torusArray(torus(0.0052, 0.00062, 12, 48)),
      link: torusArray(torus(0.00165, 0.00048, 10, 24, 1.75)),
      key: torusArray(torus(0.011, 0.0011, 14, 64)),
      look: metal
    };

    // textures
    const env = scene.env;
    const environment = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, environment);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGB9_E5, env.width, env.height, env.roughness.length + 1, 0, gl.RGB,
      gl.UNSIGNED_INT_5_9_9_9_REV, new Uint32Array(environmentBuffer));
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const detail = detailImages();
    textures = {
      environment,
      occlusion: texture2D(occlusionImage, { internal: gl.R8, format: gl.RED }),
      color: texture2D(colorImage, { internal: gl.SRGB8_ALPHA8 }),
      detailNormal: texture2D(detail.normal, { internal: gl.RGBA8, width: DETAIL_TILE, height: DETAIL_TILE, repeat: true }),
      detailSatin: texture2D(detail.satin, { internal: gl.RGBA8, repeat: true }),
      detailScratched: texture2D(detail.scratched, { internal: gl.RGBA8, repeat: true })
    };
    occlusionImage.close();
    colorImage.close();

    // the window's shadow map: fixed in the room, covering everywhere the board can swing
    const size = 2048;
    const depth = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, depth);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const keyDirection = normalize(scene.key);
    const lightTarget = [0, 0.03, 0];
    const lightView = lookAt(addScaled(lightTarget, keyDirection, 0.33), lightTarget, [0, 1, 0]);
    const lightProjection = multiply(orthographic(-0.13, 0.13, -0.13, 0.13, 0.05, 0.7), lightView);
    const bias = new Float32Array([0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 0.5, 0.5, 0.5, 1]);
    shadow = { size, depth, framebuffer, keyDirection, lightProjection, matrix: multiply(bias, lightProjection) };

    // the firmware's screen
    panel = new SiteScreen(firmware, payload.tables, signImage);
    signImage.close();
    panel.start(0, FIRMWARE_SEED);
    panel.frame(0);
    screenImage = new Uint8Array(panel.rgba.buffer);
    textures.screen = texture2D(screenImage, { internal: gl.SRGB8_ALPHA8, width: panel.width, height: panel.height });

    hanging = new HangingBoard(scene.hole, ANCHOR, HANG_Y);
    data = scene;
    ready = true;
    media.classList.toggle("isTouchActive", isTouchActive);
    new ResizeObserver(() => requestRender()).observe(media);
    requestRender();
  }

  // --- drawing -------------------------------------------------------------------------------------------------------
  function camera() {
    const eye = add(TARGET, scale([Math.sin(view.yaw) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(view.yaw) * Math.cos(PITCH)], view.distance));
    const projection = perspective(FOV, canvas.width / canvas.height, 0.01, 3);
    const viewProjection = multiply(projection, lookAt(eye, TARGET, [0, 1, 0]));
    return { eye, viewProjection, inverse: invert(viewProjection) };
  }

  function setLook(u, look, flags = {}) {
    gl.uniform3fv(u.baseColor, look.color || look.baseColor);
    gl.uniform1f(u.opacity, look.alpha);
    gl.uniform1f(u.metalness, look.metalness);
    gl.uniform1f(u.roughness, look.roughness);
    gl.uniform1f(u.clearcoat, look.clearcoat);
    gl.uniform1f(u.clearcoatRoughness, look.clearcoatRoughness);
    gl.uniform3fv(u.emissive, look.emissive);
    gl.uniform1f(u.specular, look.specular);
    gl.uniform1f(u.environmentIntensity, look.envIntensity);
    gl.uniform1i(u.detail, look.detail);
    gl.uniform1i(u.useColorMap, look.texture ? 1 : 0);
    gl.uniform1i(u.useScreen, flags.screen ? 1 : 0);
    gl.uniform1i(u.useOcclusion, flags.occlusion ? 1 : 0);
  }

  function drawScene(u, shadowPass) {
    const bodyMatrix = transform(hanging.rotation, hanging.position);
    gl.uniformMatrix4fv(u.model, false, bodyMatrix);
    gl.uniform3fv(u.positionOffset, board.offset);
    gl.uniform3fv(u.positionScale, board.scale);
    gl.bindVertexArray(board.vao);
    for (const draw of board.draws) {
      const look = draw.look;
      if (shadowPass && (look.decal || look.alpha < 1)) continue;
      if (!shadowPass) {
        setLook(u, look, { screen: draw.material === "screen", occlusion: draw.uv1 });
        gl.enable(gl.POLYGON_OFFSET_FILL);
        if (look.decal) gl.polygonOffset(-1, -4);   // printed or laid on a surface: always over it
        else gl.polygonOffset(0, 0);
        if (look.alpha < 1) {
          gl.enable(gl.BLEND);
          gl.depthMask(false);
        }
      }
      gl.drawElements(gl.TRIANGLES, draw.indices, gl.UNSIGNED_INT, draw.first * 4);
      if (!shadowPass && look.alpha < 1) {
        gl.disable(gl.BLEND);
        gl.depthMask(true);
      }
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.uniform3fv(u.positionOffset, [0, 0, 0]);
    gl.uniform3fv(u.positionScale, [1, 1, 1]);
    if (!shadowPass) setLook(u, chain.look);
    const { ring, links } = hanging.links();
    const parts = [[chain.split, ring], ...links.map((link) => [chain.link, link]),
      [chain.key, { rotation: axisAngle([0, 1, 0], 0.5), position: add(ANCHOR, [0, 0.011, 0]) }]];
    for (const [geometry, placement] of parts) {
      gl.uniformMatrix4fv(u.model, false, transform(placement.rotation, placement.position));
      gl.bindVertexArray(geometry.vao);
      gl.drawElements(gl.TRIANGLES, geometry.count, gl.UNSIGNED_INT, 0);
    }
    gl.bindVertexArray(null);
  }

  function render() {
    resize();
    const cam = camera();
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    // the page shows through around the board: colour blends, coverage accumulates
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // shadows from the window
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.framebuffer);
    gl.viewport(0, 0, shadow.size, shadow.size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const s = programs.shadow;
    gl.useProgram(s.program);
    gl.uniformMatrix4fv(s.uniforms.viewProjection, false, shadow.lightProjection);
    gl.uniformMatrix4fv(s.uniforms.shadowMatrix, false, shadow.matrix);
    drawScene(s.uniforms, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    const environmentRoughness = new Float32Array(data.env.roughness);

    const p = programs.scene;
    const u = p.uniforms;
    gl.useProgram(p.program);
    const units = [["environment", textures.environment, gl.TEXTURE_2D_ARRAY], ["shadowMap", shadow.depth],
      ["occlusion", textures.occlusion], ["colorMap", textures.color], ["screenMap", textures.screen],
      ["detailNormal", textures.detailNormal], ["detailSatin", textures.detailSatin],
      ["detailScratched", textures.detailScratched]];
    units.forEach(([name, texture, target = gl.TEXTURE_2D], unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(target, texture);
      gl.uniform1i(u[name], unit);
    });
    gl.uniform1fv(u.environmentRoughness, environmentRoughness);
    gl.uniform1f(u.exposure, 0.95);
    gl.uniform1f(u.shadowTexel, 1 / shadow.size);
    gl.uniformMatrix4fv(u.viewProjection, false, cam.viewProjection);
    gl.uniformMatrix4fv(u.shadowMatrix, false, shadow.matrix);
    gl.uniform3fv(u.cameraPosition, cam.eye);
    gl.uniform3fv(u.keyDirection, shadow.keyDirection);
    gl.uniform3fv(u.keyColor, KEY_COLOR);
    drawScene(u, false);
    canvas.hidden = false;
    if (poster) poster.style.visibility = "hidden";   // the canvas is see-through: the picture must not show under it
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(media.clientWidth * ratio));
    const height = Math.max(1, Math.round(media.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  // --- running -------------------------------------------------------------------------------------------------------
  const isActive = () => isHovered || isTouchActive || Boolean(mode);

  function requestRender() {
    if (!ready || animationFrame) return;
    lastFrameAt = performance.now();
    animationFrame = requestAnimationFrame(frame);
  }

  function frame(now) {
    animationFrame = 0;
    const seconds = Math.min((now - lastFrameAt) / 1000, 0.1);
    lastFrameAt = now;
    // the moment the pointer leaves, the screen freezes like the site's other tiles; the board swings on until it settles
    const active = isVisible && isActive();
    const swinging = isVisible && (active || !hanging.settled);
    if (swinging) hanging.update(seconds);
    if (active || pointerEvents.length > 0) {
      clock += seconds * 1000;
      const ms = Math.floor(clock);
      for (const [kind, point] of pointerEvents.splice(0)) panel.pointer(kind, point, ms);
      if (panel.frame(ms)) {
        gl.bindTexture(gl.TEXTURE_2D, textures.screen);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, panel.width, panel.height, gl.RGBA, gl.UNSIGNED_BYTE, screenImage);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
    }
    const ease = 1 - Math.pow(0.001, seconds);   // the view glides to where it was turned or moved
    view.yaw += (goal.yaw - view.yaw) * ease;
    view.distance += (goal.distance - view.distance) * ease;
    render();
    const gliding = Math.abs(goal.yaw - view.yaw) + Math.abs(goal.distance - view.distance) > 1e-5;
    if (swinging || gliding) animationFrame = requestAnimationFrame(frame);
  }

  // --- pointing: the screen works the firmware, the rest of the board swings it, anywhere else turns the view ----------
  const moveCloser = (factor) => {
    goal.distance = Math.max(0.1, Math.min(0.6, goal.distance * factor));
    requestRender();
  };
  function ray(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    const cam = camera();
    const far = cam.inverse;
    const point = (z) => {
      const v = [far[0] * x + far[4] * y + far[8] * z + far[12], far[1] * x + far[5] * y + far[9] * z + far[13],
        far[2] * x + far[6] * y + far[10] * z + far[14]];
      const w = far[3] * x + far[7] * y + far[11] * z + far[15];
      return scale(v, 1 / w);
    };
    return { origin: cam.eye, direction: normalize(sub(point(1), cam.eye)), forward: normalize(sub(TARGET, cam.eye)) };
  }

  // where a ray meets the board: the screen (only from the front) or the board's box
  function pick(event) {
    const r = ray(event);
    const origin = hanging.toLocal(r.origin);
    const direction = rotate(conjugate(hanging.rotation), r.direction);
    let best;
    for (let t = 0; t + 2 < screenQuad.length; t += 3) {
      const [a, b, c] = screenQuad.slice(t, t + 3);
      const e1 = sub(b.position, a.position), e2 = sub(c.position, a.position);
      const normal = cross(e1, e2);
      if (dot(normal, direction) >= 0) continue;   // seen from behind: not a touch
      const p = cross(direction, e2);
      const det = dot(e1, p);
      if (Math.abs(det) < 1e-12) continue;
      const s = sub(origin, a.position);
      const u = dot(s, p) / det;
      const qv = cross(s, e1);
      const v = dot(direction, qv) / det;
      const distance = dot(e2, qv) / det;
      if (u < 0 || v < 0 || u + v > 1 || distance <= 0) continue;
      const uv = [0, 1].map((k) => a.uv[k] * (1 - u - v) + b.uv[k] * u + c.uv[k] * v);
      best = { kind: "touch", distance, uv };
    }
    if (best) return { ...best, ray: r };   // the screen first: the frame around it stands a little proud of it
    let near = -Infinity, far = Infinity;
    for (let c = 0; c < 3; c++) {
      if (Math.abs(direction[c]) < 1e-12) {
        if (origin[c] < bounds.lo[c] || origin[c] > bounds.hi[c]) return undefined;
        continue;
      }
      let t0 = (bounds.lo[c] - origin[c]) / direction[c], t1 = (bounds.hi[c] - origin[c]) / direction[c];
      if (t0 > t1) [t0, t1] = [t1, t0];
      near = Math.max(near, t0);
      far = Math.min(far, t1);
    }
    if (near > far || far <= 0) return undefined;
    return { kind: "grab", point: addScaled(r.origin, r.direction, Math.max(near, 0)), ray: r };
  }

  const screenPixel = (uv) => ({
    x: Math.min(panel.width - 1, Math.max(0, Math.floor(uv[0] * panel.width))),
    y: Math.min(panel.height - 1, Math.max(0, Math.floor(uv[1] * panel.height)))
  });

  function updateInteraction(wasActive, restoreGrid = false) {
    if (!wasActive && isActive()) {
      window.galleryEffects?.activate?.("dontPokeMe");
      window.siteBackgroundEffects?.fadeOutEffect?.();
      load();
    } else if (wasActive && !isActive() && restoreGrid) {
      window.siteBackgroundEffects?.restoreGridFromTransparent?.();
    }
    updateLoadingStatus();
    requestRender();
  }

  function setHovered(hovered, target) {
    if (isHovered === hovered) return;
    const wasActive = isActive();
    isHovered = hovered;
    updateInteraction(wasActive, !target?.closest?.(".gallery > .tile"));
  }

  function setTouchActive(active, restoreGrid) {
    if (isTouchActive === active) return;
    const wasActive = isActive();
    isTouchActive = active;
    media.classList.toggle("isTouchActive", active && ready);
    updateInteraction(wasActive, restoreGrid);
  }

  function updateCursor(event) {
    if (!ready || mode || event.pointerType === "touch") return;
    const hit = pick(event);
    media.style.cursor = !hit ? "" : hit.kind === "touch" ? "pointer" : "grab";
  }

  function finishPointerInteraction() {
    if (mode?.kind === "touch") pointerEvents.push(["up", mode.point]);
    else if (mode?.kind === "grab") hanging.endGrab();
    mode = undefined;
    media.style.cursor = "";
  }

  document.addEventListener("gallery:effectactivate", (event) => {
    if (event.detail?.effect !== "dontPokeMe") setTouchActive(false);
  });
  document.addEventListener("click", (event) => {
    if (!event.target?.closest?.(".image, a")) setTouchActive(false, true);
  });
  tile.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "touch") setHovered(true, event.target);
  });
  tile.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "touch") setHovered(false, event.relatedTarget);
    if (!mode) media.style.cursor = "";
  });

  media.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") {
      if (!isTouchActive || !ready) {
        if (event.isPrimary && !mode) {
          touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
        }
        return;
      }
      if (touches.size === 2 || (touches.size === 0 && (!event.isPrimary || mode))) return;
      touches.set(event.pointerId, [event.clientX, event.clientY]);
      if (touches.size === 2) {
        event.preventDefault();
        finishPointerInteraction();
        const [a, b] = [...touches.values()];
        mode = { kind: "pinch", span: Math.hypot(a[0] - b[0], a[1] - b[1]) };
        media.setPointerCapture(event.pointerId);
        requestRender();
        return;
      }
    }
    if (event.button !== 0 || !ready || mode) return;
    event.preventDefault();
    const hit = pick(event);
    if (!hit) {
      mode = { kind: "turn", id: event.pointerId, x: event.clientX };
      media.setPointerCapture(event.pointerId);
      return;
    }
    if (hit?.kind === "touch") {
      mode = { kind: "touch", id: event.pointerId, point: screenPixel(hit.uv) };
      pointerEvents.push(["down", mode.point]);
    } else {
      mode = { kind: "grab", id: event.pointerId, normal: scale(hit.ray.forward, -1), point: hit.point };
      hanging.startGrab(hit.point);
      media.style.cursor = "grabbing";
    }
    media.setPointerCapture(event.pointerId);
    requestRender();
  });

  media.addEventListener("pointermove", (event) => {
    if (touchStart?.id === event.pointerId) {
      if (Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y) > 8) touchStart = undefined;
      return;
    }
    const isTrackedTouch = touches.has(event.pointerId);
    if (isTrackedTouch) touches.set(event.pointerId, [event.clientX, event.clientY]);
    if (mode?.kind === "pinch") {
      if (!isTrackedTouch) return;
      const [a, b] = [...touches.values()];
      const span = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (span > 0 && mode.span > 0) moveCloser(mode.span / span);
      mode.span = span;
      return;
    }
    if (!mode || mode.id !== event.pointerId) {
      updateCursor(event);
      return;
    }
    if (mode.kind === "turn") {
      goal.yaw -= (event.clientX - mode.x) * 2 * Math.PI / media.clientHeight;
      mode.x = event.clientX;
      requestRender();
      return;
    }
    if (mode.kind === "touch") {
      const hit = pick(event);
      if (hit?.kind === "touch") mode.point = screenPixel(hit.uv);
      pointerEvents.push(["move", mode.point]);
    } else {
      // the grabbed point follows the pointer across a plane facing the camera
      const r = ray(event);
      const denominator = dot(r.direction, mode.normal);
      if (Math.abs(denominator) > 1e-6) {
        hanging.moveGrab(addScaled(r.origin, r.direction, dot(sub(mode.point, r.origin), mode.normal) / denominator));
      }
    }
    requestRender();
  });

  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    media.addEventListener(type, (event) => {
      if (touchStart?.id === event.pointerId) {
        const distance = Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y);
        touchStart = undefined;
        if (type === "pointerup" && distance <= 8) setTouchActive(true);
      }
      const wasTracked = touches.delete(event.pointerId);
      if (mode?.kind === "pinch") {
        if (wasTracked) mode = undefined;
        return;
      }
      if (!mode || mode.id !== event.pointerId) return;
      const wasActive = isActive();
      const target = type === "pointerup" ? document.elementFromPoint(event.clientX, event.clientY) : null;
      if (type === "pointerup" && event.pointerType !== "touch") isHovered = tile.contains(target);
      finishPointerInteraction();
      updateInteraction(wasActive, !target?.closest?.(".gallery > .tile"));
    });
  }

  media.addEventListener("wheel", (event) => {
    if (!ready || !isActive()) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? media.clientHeight : 1;
    moveCloser(Math.exp(event.deltaY * unit * 0.001));
  }, { passive: false });

  new IntersectionObserver((entries) => {
    isVisible = entries.some((entry) => entry.isIntersecting);
    if (isVisible) requestRender();
  }).observe(media);

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    fail(new Error("描画コンテキストが失われました。再読み込みしてください。"));
  });

  // --- loading -------------------------------------------------------------------------------------------------------
  function loadData() {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.fetchPriority = "high";
      script.src = dataUrl;
      script.onload = () => {
        const payload = window.dontPokeMeData;
        delete window.dontPokeMeData;
        script.remove();
        if (payload?.scene && payload?.mesh) resolve(payload);
        else reject(new Error("Don't poke me のデータを読み込めませんでした。"));
      };
      script.onerror = () => {
        script.remove();
        reject(new Error("Don't poke me のデータを読み込めませんでした。"));
      };
      document.head.appendChild(script);
    });
  }

  function load() {
    if (loading || ready) return;
    loading = loadData().then(initialize).catch(fail).finally(() => {
      loading = undefined;
      updateLoadingStatus();
    });
    updateLoadingStatus();
  }

  function fail(error) {
    ready = false;
    canvas.hidden = true;
    if (poster) poster.style.visibility = "";
    console.error(error);
  }

  function updateLoadingStatus() {
    loadingStatus.hidden = !loading || !(isHovered || isTouchActive);
  }

  if (typeof DecompressionStream !== "undefined") {
    window.galleryEffects?.preloadWhenIdle?.(dataUrl, "script", () => !loading && !ready);
  }

  if (window.dontPokeMeDebug) {   // the build's poster and checks (make_tile.py's test page sets the flag)
    window.dontPokeMeDebug = {
      load: () => { load(); return loading; },
      get ready() { return ready; },
      get hanging() { return hanging; },
      get panel() { return panel; },
      render: () => render(), canvas, pick, pointerEvents, view, goal
    };
  }
})();
