import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/ws/lib/constants.js"(exports, module) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: /* @__PURE__ */ Symbol("kIsForOnEventAttribute"),
      kListener: /* @__PURE__ */ Symbol("kListener"),
      kStatusCode: /* @__PURE__ */ Symbol("status-code"),
      kWebSocket: /* @__PURE__ */ Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/ws/lib/buffer-util.js"(exports, module) {
    "use strict";
    var { websocketMask, websocketUnmask } = __require("http");
    var {
      types: { isAnyArrayBuffer }
    } = __require("util");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function concatSlow(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) {
        const buf = list[0];
        if (buf.length === buf.buffer.byteLength) return buf;
        const target2 = Buffer.allocUnsafeSlow(buf.length);
        target2.set(buf);
        return target2;
      }
      const target = Buffer.allocUnsafeSlow(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (isAnyArrayBuffer(data)) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module.exports = {
      concat,
      concatSlow,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module.exports.mask = function(source, mask, output, offset, length) {
        if (length < 24) _mask(source, mask, output, offset, length);
        else websocketMask(source, mask, output, offset, length);
      };
      module.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = __require("bufferutil");
        module.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/ws/lib/limiter.js"(exports, module) {
    "use strict";
    var kDone = /* @__PURE__ */ Symbol("kDone");
    var kRun = /* @__PURE__ */ Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module.exports = Limiter;
  }
});

// node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/ws/lib/permessage-deflate.js"(exports, module) {
    "use strict";
    var zlib = __require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode, NOOP } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = /* @__PURE__ */ Symbol("permessage-deflate");
    var kTotalLength = /* @__PURE__ */ Symbol("total-length");
    var kCallback = /* @__PURE__ */ Symbol("callback");
    var kBuffers = /* @__PURE__ */ Symbol("buffers");
    var windowBitsRegex = /^(?:[89]|1[0-5])$/;
    var zlibLimiter;
    var PerMessageDeflate2 = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        if (response.length > 1) {
          throw new Error("Multiple extension negotiation responses");
        }
        const params = response[0];
        if (!params.client_no_context_takeover) {
          if (this._options.clientNoContextTakeover) {
            params.client_no_context_takeover = true;
          }
        } else if (this._options.clientNoContextTakeover === false) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (this._options.serverNoContextTakeover && !params.server_no_context_takeover) {
          throw new Error('Missing parameter "server_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        if (typeof this._options.serverMaxWindowBits === "number" && (!params.server_max_window_bits || params.server_max_window_bits > this._options.serverMaxWindowBits)) {
          throw new Error('Missing or invalid parameter "server_max_window_bits"');
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                if (!windowBitsRegex.test(value)) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = +value;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              if (!windowBitsRegex.test(value)) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = +value;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          if (!this._inflate) {
            return;
          }
          const concat = fin ? bufferUtil.concat : bufferUtil.concatSlow;
          const data2 = concat(this._inflate[kBuffers], this._inflate[kTotalLength]);
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module.exports = PerMessageDeflate2;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this.removeListener("data", inflateOnData);
      this.removeListener("error", inflateOnError);
      this.on("error", NOOP);
      this.close();
      this[kPerMessageDeflate]._inflate = null;
      const err = new RangeError("Max payload size exceeded");
      err.code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      err[kStatusCode] = 1009;
      this[kCallback](err);
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/ws/lib/validation.js"(exports, module) {
    "use strict";
    var { isUtf8 } = __require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = __require("utf-8-validate");
        module.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/ws/lib/receiver.js"(exports, module) {
    "use strict";
    var { Writable: Writable3 } = __require("stream");
    var PerMessageDeflate2 = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable3 {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._headIndex = 0;
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._errored || this._opcode === 8 && this._state === GET_INFO) {
          cb();
          return;
        }
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        const head = this._buffers[this._headIndex];
        if (n === head.length) {
          this._headIndex++;
          if (!this._fin && !this._compressed && this._state === GET_DATA && head.length !== head.buffer.byteLength) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(head);
            return dst2;
          }
          return head;
        }
        if (n < head.length) {
          this._buffers[this._headIndex] = new FastBuffer(
            head.buffer,
            head.byteOffset + n,
            head.length - n
          );
          if (!this._fin && !this._compressed && this._state === GET_DATA) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(new Uint8Array(head.buffer, head.byteOffset, n));
            return dst2;
          }
          return new FastBuffer(head.buffer, head.byteOffset, n);
        }
        let dst;
        if (!this._fin && !this._compressed && this._state === GET_DATA) {
          dst = Buffer.allocUnsafeSlow(n);
        } else {
          dst = Buffer.allocUnsafe(n);
        }
        do {
          const buf = this._buffers[this._headIndex];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(buf, offset);
            this._headIndex++;
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[this._headIndex] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Flushes already consumed buffers.
       *
       * @private
       */
      flushConsumedBuffers() {
        if (this._headIndex === 0) return;
        this._buffers.splice(0, this._headIndex);
        this._headIndex = 0;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this.flushConsumedBuffers();
              this._loop = false;
              return;
          }
        } while (this._loop);
        this.flushConsumedBuffers();
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        let buf = this._buffers[this._headIndex];
        if (buf.length > 2) {
          this._bufferedBytes -= 2;
          this._buffers[this._headIndex] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + 2,
            buf.length - 2
          );
        } else {
          buf = this.consume(2);
        }
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate2.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module.exports = Receiver2;
  }
});

// node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/ws/lib/sender.js"(exports, module) {
    "use strict";
    var { Duplex } = __require("stream");
    var { randomFillSync } = __require("crypto");
    var {
      types: { isUint8Array }
    } = __require("util");
    var PerMessageDeflate2 = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = /* @__PURE__ */ Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module.exports = Sender2;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/ws/lib/event-target.js"(exports, module) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = /* @__PURE__ */ Symbol("kCode");
    var kData = /* @__PURE__ */ Symbol("kData");
    var kError = /* @__PURE__ */ Symbol("kError");
    var kMessage = /* @__PURE__ */ Symbol("kMessage");
    var kReason = /* @__PURE__ */ Symbol("kReason");
    var kTarget = /* @__PURE__ */ Symbol("kTarget");
    var kType = /* @__PURE__ */ Symbol("kType");
    var kWasClean = /* @__PURE__ */ Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/ws/lib/extension.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension2) => {
        let configurations = extensions[extension2];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension2].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module.exports = { format, parse };
  }
});

// node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/ws/lib/websocket.js"(exports, module) {
    "use strict";
    var EventEmitter2 = __require("events");
    var https = __require("https");
    var http2 = __require("http");
    var net2 = __require("net");
    var querystring = __require("querystring");
    var tls = __require("tls");
    var { randomBytes, createHash } = __require("crypto");
    var { Duplex, Readable: Readable4 } = __require("stream");
    var { URL: URL2 } = __require("url");
    var PerMessageDeflate2 = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = /* @__PURE__ */ Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter2 {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options = initAsClient(this, address, protocols, options);
        } else {
          this._isServer = true;
        }
        if (options.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options.closeTimeout;
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate2.extensionName]) {
          this._extensions[PerMessageDeflate2.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate2.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        maxPendingAutoPongs: 60,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL2) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL2(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL2(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes(16).toString("base64");
      const request = isSecure ? https.request : http2.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate2({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate2.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        try {
          req = websocket._req = request(opts);
        } catch (err) {
          if (websocket._redirects === 0) throw err;
          emitErrorAndClose(websocket, err);
          return;
        }
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("information", (info) => {
        if (req[kAborted]) return;
        abortHandshake(
          websocket,
          req,
          `Unexpected server response: ${info.statusCode}`
        );
      });
      req.on("response", (res) => {
        if (req[kAborted]) return;
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL2(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        if (req[kAborted]) return;
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate2.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate2.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
      return opts;
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net2.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net2.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong && websocket.readyState === WebSocket2.OPEN) {
        if (websocket._maxPendingAutoPongs > 0 && websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs) {
          websocket.terminate();
        } else {
          websocket._pendingAutoPongs++;
          websocket.pong(data, !this._isServer, websocket._autoPongComplete);
        }
      }
      websocket.emit("ping", data);
    }
    function autoPongComplete(websocket) {
      websocket._pendingAutoPongs--;
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/ws/lib/stream.js"(exports, module) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = __require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module.exports = createWebSocketStream2;
  }
});

// node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/ws/lib/subprotocol.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module.exports = { parse };
  }
});

// node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/ws/lib/websocket-server.js"(exports, module) {
    "use strict";
    var EventEmitter2 = __require("events");
    var http2 = __require("http");
    var { Duplex } = __require("stream");
    var { createHash } = __require("crypto");
    var extension2 = require_extension();
    var PerMessageDeflate2 = require_permessage_deflate();
    var subprotocol2 = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter2 {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
       *     pending automatic pongs
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          maxPendingAutoPongs: 60,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http2.createServer((req, res) => {
            const body = http2.STATUS_CODES[426];
            res.writeHead(426, {
              Connection: "Upgrade",
              "Content-Length": body.length,
              "Content-Type": "text/plain",
              Upgrade: "websocket"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message, {
            Allow: "GET"
          });
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== "13" && version !== "8") {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol2.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate2({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension2.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate2.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate2.extensionName]);
              extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === "8" ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate2.extensionName]) {
          const params = extensions[PerMessageDeflate2.extensionName].params;
          const value = extension2.format({
            [PerMessageDeflate2.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module.exports = WebSocketServer2;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http2.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http2.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// src/async.ts
import { setTimeout as sleep } from "node:timers/promises";

// node_modules/@docker/sandbox-sdk/dist/index.js
import { STATUS_CODES } from "http";
import { execFile } from "child_process";
import { promisify } from "util";
import { posix as posix2 } from "path";
import { randomUUID } from "crypto";
import { STATUS_CODES as STATUS_CODES2 } from "http";
import http from "http";
import { Readable } from "stream";
import net from "net";
import { EventEmitter } from "events";
import { Readable as Readable2, PassThrough, Writable } from "stream";
import { Writable as Writable2 } from "stream";

// node_modules/ws/wrapper.mjs
var import_stream = __toESM(require_stream(), 1);
var import_extension = __toESM(require_extension(), 1);
var import_permessage_deflate = __toESM(require_permessage_deflate(), 1);
var import_receiver = __toESM(require_receiver(), 1);
var import_sender = __toESM(require_sender(), 1);
var import_subprotocol = __toESM(require_subprotocol(), 1);
var import_websocket = __toESM(require_websocket(), 1);
var import_websocket_server = __toESM(require_websocket_server(), 1);
var wrapper_default = import_websocket.default;

// node_modules/@docker/sandbox-sdk/dist/index.js
import { randomUUID as randomUUID2 } from "crypto";
import { Readable as Readable3 } from "stream";
var __knownSymbol = (name, symbol) => (symbol = Symbol[name]) ? symbol : /* @__PURE__ */ Symbol.for("Symbol." + name);
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __using = (stack, value, async) => {
  if (value != null) {
    if (typeof value !== "object" && typeof value !== "function") __typeError("Object expected");
    var dispose, inner;
    if (async) dispose = value[__knownSymbol("asyncDispose")];
    if (dispose === void 0) {
      dispose = value[__knownSymbol("dispose")];
      if (async) inner = dispose;
    }
    if (typeof dispose !== "function") __typeError("Object not disposable");
    if (inner) dispose = function() {
      try {
        inner.call(this);
      } catch (e) {
        return Promise.reject(e);
      }
    };
    stack.push([async, dispose, value]);
  } else if (async) {
    stack.push([async]);
  }
  return value;
};
var __callDispose = (stack, error, hasError) => {
  var E = typeof SuppressedError === "function" ? SuppressedError : function(e, s, m, _) {
    return _ = Error(m), _.name = "SuppressedError", _.error = e, _.suppressed = s, _;
  };
  var fail = (e) => error = hasError ? new E(e, error, "An error was suppressed during disposal") : (hasError = true, e);
  var next = (it) => {
    while (it = stack.pop()) {
      try {
        var result = it[1] && it[1].call(it[2]);
        if (it[0]) return Promise.resolve(result).then(next, (e) => (fail(e), next()));
      } catch (e) {
        fail(e);
      }
    }
    if (hasError) throw error;
  };
  return next();
};
var SandboxError = class extends Error {
  /**
   * The API error code the error matches: the server's code on a {@link SandboxApiError}, or the
   * code the SDK gives a call it refuses for the same reason, such as `invalid_argument`.
   */
  code;
  constructor(message, options) {
    super(message, options);
    this.name = "SandboxError";
    this.code = options?.code;
  }
  /** An argument is invalid. */
  get isInvalidArgument() {
    return this.code === "invalid_argument";
  }
  /** A value is out of range. */
  get isOutOfRange() {
    return this.code === "out_of_range";
  }
  /** The call is not authenticated. */
  get isUnauthenticated() {
    return this.code === "unauthenticated";
  }
  /** The caller may not make the call. */
  get isPermissionDenied() {
    return this.code === "permission_denied";
  }
  /** The resource was not found. */
  get isNotFound() {
    return this.code === "not_found";
  }
  /** The resource does not allow the method. */
  get isMethodNotAllowed() {
    return this.code === "method_not_allowed";
  }
  /** The call conflicts with the state of the resource. */
  get isConflict() {
    return this.code === "conflict";
  }
  /** The resource already exists. */
  get isAlreadyExists() {
    return this.code === "already_exists";
  }
  /** The resource changed since it was read; read it again before deciding whether to retry. */
  get isFailedPrecondition() {
    return this.code === "failed_precondition";
  }
  /** The resource is gone. */
  get isGone() {
    return this.code === "gone";
  }
  /** The request is too large. */
  get isRequestTooLarge() {
    return this.code === "request_too_large";
  }
  /** The media type is not supported. */
  get isUnsupportedMediaType() {
    return this.code === "unsupported_media_type";
  }
  /** A limit was reached. */
  get isResourceExhausted() {
    return this.code === "resource_exhausted";
  }
  /** The API failed internally. */
  get isInternal() {
    return this.code === "internal";
  }
  /** The operation does not support part of the request; {@link NotSupportedError} is the SDK's refusal before sending. */
  get isUnsupported() {
    return this.code === "unsupported";
  }
  /** The API does not implement the operation. */
  get isUnimplemented() {
    return this.code === "unimplemented";
  }
  /** A service behind the API failed. */
  get isUpstreamError() {
    return this.code === "upstream_error";
  }
  /** The API is unavailable. */
  get isUnavailable() {
    return this.code === "unavailable";
  }
  /** The deadline was exceeded. */
  get isDeadlineExceeded() {
    return this.code === "deadline_exceeded";
  }
};
var ProcessOutputError = class extends SandboxError {
  /** Takes the code of the error it wraps, so that an API refusal still matches its getter. */
  constructor(message, output, options) {
    super(message, {
      ...options,
      code: options?.cause instanceof SandboxError ? options.cause.code : void 0
    });
    this.output = output;
    this.name = "ProcessOutputError";
  }
  output;
};
var ProcessOutputLostError = class extends ProcessOutputError {
  constructor(output, options) {
    super(
      "Process output is no longer retained at the requested cursor",
      output,
      options
    );
    this.name = "ProcessOutputLostError";
  }
};
var ProcessExitError = class extends SandboxError {
  exitCode;
  reason;
  /** Standard error, captured by `output()`. */
  stderr;
  /** What the call returns on success: standard output for `output()`, both streams for `combinedOutput()`. */
  output;
  constructor(exit, captured) {
    super(
      exit.reason ? `Process exited with code ${exit.exitCode} (${exit.reason})` : `Process exited with code ${exit.exitCode}`
    );
    this.name = "ProcessExitError";
    this.exitCode = exit.exitCode;
    this.reason = exit.reason;
    this.stderr = captured?.stderr;
    this.output = captured?.output;
  }
};
var NotDeclaredError = class extends SandboxError {
  constructor(command) {
    super(`The kits declare no command ${command}`);
    this.command = command;
    this.name = "NotDeclaredError";
  }
  command;
};
var NoPtyError = class extends SandboxError {
  constructor(message) {
    super(message);
    this.name = "NoPtyError";
  }
};
var PtyOutputError = class extends SandboxError {
  constructor() {
    super(
      "The output of a process on a pseudo-terminal is the pty stream, not stdout or stderr"
    );
    this.name = "PtyOutputError";
  }
};
var OutputTakenError = class extends SandboxError {
  constructor() {
    super(
      "The output of the attachment is already read through another form; to read stdout and stderr both, use streams()"
    );
    this.name = "OutputTakenError";
  }
};
var AttachmentClosedError = class extends SandboxError {
  constructor() {
    super("The attachment is closed");
    this.name = "AttachmentClosedError";
  }
};
var DisplayNameNotUniqueError = class extends SandboxError {
  constructor(displayName, ids) {
    super(
      `Several sandboxes have the display name "${displayName}": ${ids.join(", ")}`
    );
    this.displayName = displayName;
    this.name = "DisplayNameNotUniqueError";
    this.ids = [...ids];
  }
  displayName;
  ids;
};
var SandboxApiError = class _SandboxApiError extends SandboxError {
  /** The HTTP status; zero for a failure sent over an interact connection. */
  statusCode;
  reason;
  requestId;
  idempotencyKey;
  details;
  info;
  /** The method of the request the server refused, such as `POST`. */
  method;
  /** The path of the request the server refused, such as `/v0/sandboxes`. */
  path;
  /** The message the server sent; `message` adds the call, status, code, reason and request ID. */
  serverMessage;
  constructor(init) {
    super(apiErrorMessage(init), { code: init.code });
    this.name = "SandboxApiError";
    this.statusCode = init.statusCode;
    this.reason = init.reason;
    this.requestId = init.requestId;
    this.idempotencyKey = init.idempotencyKey;
    this.details = init.details;
    this.info = init.info;
    this.method = init.method;
    this.path = init.path;
    this.serverMessage = init.message;
  }
  /**
   * @internal A copy with `redact` applied to the message, info, request ID and the documented
   * detail fields; the status, code, reason and idempotency key are unchanged.
   */
  redacted(redact) {
    let details;
    if (this.details) {
      details = { reason: this.details.reason };
      for (const field of [
        "header",
        "field",
        "state",
        "operation",
        "aspect"
      ]) {
        const value = this.details[field];
        if (typeof value === "string") details[field] = redact(value);
      }
    }
    return new _SandboxApiError({
      statusCode: this.statusCode,
      code: this.code,
      reason: this.reason,
      message: redact(this.serverMessage),
      requestId: this.requestId && redact(this.requestId),
      idempotencyKey: this.idempotencyKey,
      details,
      info: this.info && redact(this.info),
      method: this.method,
      path: this.path
    });
  }
  /**
   * The server answered 504 with reason `OUTCOME_UNKNOWN`: the mutation may have happened.
   * Replay the same request with `idempotencyKey` to learn its outcome.
   */
  get isOutcomeUnknown() {
    return this.statusCode === 504 && this.reason === "OUTCOME_UNKNOWN";
  }
  /** The name is already in use. */
  get isNameInUse() {
    return this.reason === "NAME_IN_USE";
  }
  /** The sandbox is not running. */
  get isSandboxNotRunning() {
    return this.reason === "SANDBOX_NOT_RUNNING";
  }
  /** The call was rate limited. */
  get isRateLimited() {
    return this.reason === "RATE_LIMITED";
  }
  /** A bound secret is not approved for the domains its kit injects it into; approve them with `secrets.approveDomains` and retry. */
  get isBindingApprovalRequired() {
    return this.reason === "BINDING_APPROVAL_REQUIRED";
  }
  /** A policy ID does not exist or cannot be attached by the caller, such as one given to a sandbox creation. */
  get isPolicyUnknown() {
    return this.reason === "POLICY_UNKNOWN";
  }
  /** The policy belongs to a sandbox, so it cannot be changed, deleted or attached. */
  get isPolicyManagedBySandbox() {
    return this.reason === "POLICY_MANAGED_BY_SANDBOX";
  }
  /** The secret belongs to a sandbox. */
  get isSecretManagedBySandbox() {
    return this.reason === "SECRET_MANAGED_BY_SANDBOX";
  }
  /** A secret already exists for the service type. */
  get isServiceTypeInUse() {
    return this.reason === "SERVICE_TYPE_IN_USE";
  }
  /** The volume is attached to a sandbox. */
  get isVolumeAttached() {
    return this.reason === "VOLUME_ATTACHED";
  }
};
function apiErrorMessage(init) {
  let message = init.method || init.path ? `${init.method} ${init.path}: ` : "";
  if (init.statusCode) message += `HTTP ${init.statusCode} `;
  message += `${init.code || STATUS_CODES[init.statusCode] || "error"}: ${init.message}`;
  if (init.reason) message += ` (reason ${init.reason})`;
  if (init.requestId) message += ` (request id ${init.requestId})`;
  return message;
}
var OperationError = class extends SandboxError {
  state;
  constructor(state) {
    const { failure } = state;
    const detail = failure ? `${failure.reason}: ${failure.message}` : state.superseded ? "operation was superseded" : "operation failed";
    super(`Operation ${state.id} (${state.kind}) failed: ${detail}`);
    this.name = "OperationError";
    this.state = state;
  }
};
var NotSupportedError = class extends SandboxError {
  action;
  input;
  constructor(action, input) {
    super(
      input ? `Deployment does not support input "${input}" for action "${action}"` : `Deployment does not support action "${action}"`
    );
    this.name = "NotSupportedError";
    this.action = action;
    this.input = input;
  }
};
var REFRESH_MARGIN_MS = 5 * 60 * 1e3;
var MIN_BACKGROUND_REFRESH_INTERVAL_MS = 30 * 1e3;
var FETCH_TIMEOUT_MS = 5 * 60 * 1e3;
var TokenCache = class {
  constructor(source, now = () => Date.now()) {
    this.source = source;
    this.now = now;
  }
  source;
  now;
  #cached;
  #inflight;
  lastBgRefreshAt = 0;
  async getToken(signal) {
    if (signal?.aborted) {
      throw signal.reason ?? new Error("Aborted");
    }
    const nowMs = this.now();
    const current2 = this.#cached;
    if (current2 && this.isValid(current2, nowMs)) {
      if (this.shouldBackgroundRefresh(current2, nowMs)) {
        this.triggerBackgroundRefresh(nowMs);
      }
      return current2.value;
    }
    const token = await this.fetchShared(signal);
    return token.value;
  }
  /**
   * Drops the cached token (e.g. after receiving HTTP 401).
   * If `expectedValue` is provided, only invalidates if the cache still holds that exact token.
   */
  invalidate(expectedValue) {
    if (expectedValue === void 0 || this.#cached?.value === expectedValue) {
      this.#cached = void 0;
    }
  }
  isValid(token, nowMs) {
    if (!token.expiry) return true;
    return token.expiry.getTime() > nowMs;
  }
  shouldBackgroundRefresh(token, nowMs) {
    if (!token.expiry) return false;
    const remaining = token.expiry.getTime() - nowMs;
    if (remaining > REFRESH_MARGIN_MS) return false;
    return !this.#inflight && nowMs - this.lastBgRefreshAt >= MIN_BACKGROUND_REFRESH_INTERVAL_MS;
  }
  triggerBackgroundRefresh(nowMs) {
    this.lastBgRefreshAt = nowMs;
    void this.startFetch().catch(() => {
    });
  }
  startFetch() {
    if (this.#inflight) {
      return this.#inflight;
    }
    const promise = this.source.getToken(AbortSignal.timeout(FETCH_TIMEOUT_MS)).then((token) => {
      if (!token.value) {
        throw new SandboxError("Token source returned an empty token");
      }
      if (token.expiry && token.expiry.getTime() <= this.now()) {
        throw new SandboxError(
          `Token source returned a token that expired at ${token.expiry.toISOString()}; check the local clock`
        );
      }
      this.#cached = token;
      return token;
    }).finally(() => {
      this.#inflight = void 0;
    });
    this.#inflight = promise;
    return promise;
  }
  async fetchShared(signal) {
    const shared = this.startFetch();
    if (!signal) {
      return shared;
    }
    if (signal.aborted) {
      throw signal.reason ?? new Error("Aborted");
    }
    return new Promise((resolve, reject) => {
      const onAbort = () => reject(signal.reason ?? new Error("Aborted"));
      signal.addEventListener("abort", onAbort, { once: true });
      shared.then(
        (token) => {
          signal.removeEventListener("abort", onAbort);
          resolve(token);
        },
        (err) => {
          signal.removeEventListener("abort", onAbort);
          reject(err);
        }
      );
    });
  }
};
var MAX_ANSWER_BYTES = 1 << 20;
var LARGE_ANSWER_BYTES = 16 << 20;
async function readLimited(response, limit) {
  const parts = [];
  let size = 0;
  let truncated = false;
  const reader = response.body?.getReader();
  if (reader) {
    for (; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > limit) {
        parts.push(value.subarray(0, limit - size));
        size = limit;
        truncated = true;
        await reader.cancel().catch(() => {
        });
        break;
      }
      parts.push(value);
      size += value.byteLength;
    }
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.byteLength;
  }
  return { bytes, truncated };
}
var CLOUD_PRODUCTION_API_URL = "https://public-api.docker.com";
var CLOUD_PRODUCTION_HUB_LOGIN_URL = "https://hub.docker.com/v2/auth/token";
var SDK_VERSION = "0.1.0";
var USER_AGENT = userAgent();
function userAgent() {
  const { Bun, Deno } = globalThis;
  const [runtime, version] = typeof Bun?.version === "string" ? ["bun", Bun.version] : typeof Deno?.version?.deno === "string" ? ["deno", Deno.version.deno] : ["node", process.versions.node];
  const token = version.replace(/^v/, "").match(/^[A-Za-z0-9!#$%&'*+.^_`|~-]+/)?.[0] ?? "unknown";
  const os = process.platform === "win32" ? "windows" : process.platform.toLowerCase();
  const arch = process.arch === "x64" ? "amd64" : process.arch.toLowerCase();
  return `docker-sandbox-sdk-typescript/${SDK_VERSION} (${runtime}/${token}; ${os}/${arch})`;
}
function currentLocalHost() {
  return {
    platform: process.platform,
    home: process.env.HOME ?? "",
    uid: process.getuid?.() ?? -1,
    env: process.env
  };
}
var DEFAULT_PIPE_PATH = "\\\\.\\pipe\\docker_kaname_sandboxd";
function localDaemonAddress(socketPath, host) {
  if (socketPath !== void 0)
    return requireDaemonAddress(host.platform, socketPath, "socketPath");
  if (host.platform === "win32") return DEFAULT_PIPE_PATH;
  return requireDaemonAddress(
    host.platform,
    defaultSocketPath(host),
    "the local daemon's default socket"
  );
}
function defaultSocketPath({ platform, home, uid, env }) {
  if (!home)
    throw new SandboxError(
      "The local daemon's default socket needs a home directory (HOME); pass socketPath"
    );
  const stateDir = platform === "darwin" ? posix2.join(
    home,
    "Library",
    "Application Support",
    "com.docker.sandboxes"
  ) : posix2.join(
    env.XDG_STATE_HOME || posix2.join(home, ".local", "state"),
    "sandboxes"
  );
  const socket = posix2.join(stateDir, "sandboxes", "sandboxd", "sandboxd.sock");
  const maxBytes = platform === "darwin" ? 103 : 107;
  if (Buffer.byteLength(socket) <= maxBytes) return socket;
  const alias = posix2.join(home, ".sbx", "run", "d");
  const containerdSocket = posix2.join(
    alias,
    "containerd",
    "containerd.sock.ttrpc"
  );
  return posix2.join(
    Buffer.byteLength(containerdSocket) <= Math.min(maxBytes, 104) ? alias : `/tmp/sboxd-${uid}-sandboxes`,
    "sandboxd.sock"
  );
}
function pipeName(address) {
  for (const prefix of ["\\\\.\\pipe\\", "//./pipe/"])
    if (address.startsWith(prefix)) return address.slice(prefix.length);
  return void 0;
}
var OS_NAMES = {
  win32: "Windows",
  darwin: "macOS",
  linux: "Linux"
};
function requireDaemonAddress(platform, address, what) {
  const pipe = pipeName(address);
  if (platform === "win32") {
    if (pipe === void 0)
      throw new SandboxError(
        `${what} "${address}": on Windows the daemon listens on a named pipe; pass \\\\.\\pipe\\<name> or //./pipe/<name>`
      );
    if (!pipe || /[\\/]/.test(pipe))
      throw new SandboxError(
        `${what} "${address}": a pipe name is not empty and has no separator; pass \\\\.\\pipe\\<name> or //./pipe/<name>`
      );
    return `\\\\.\\pipe\\${pipe}`;
  }
  if (pipe !== void 0)
    throw new SandboxError(
      `${what} "${address}" is a named pipe; on ${OS_NAMES[platform] ?? platform} the daemon listens on a Unix socket; pass its absolute path`
    );
  if (!posix2.isAbsolute(address))
    throw new SandboxError(
      `${what} "${address}" must be the absolute path of a Unix socket`
    );
  return address;
}
function resolveLocalTarget(options) {
  if (options?.baseUrl) {
    const url = validateHttpUrl(options.baseUrl, "Local API base URL", true);
    return { mode: "local", baseUrl: url };
  }
  return {
    mode: "local",
    socketPath: localDaemonAddress(options?.socketPath, currentLocalHost()),
    baseUrl: "http://localhost"
  };
}
function resolveCloudTarget(options) {
  const allowHttp = options?.allowInsecureHttp ?? false;
  const baseUrl = validateHttpUrl(
    options?.baseUrl ?? CLOUD_PRODUCTION_API_URL,
    "Cloud API base URL",
    allowHttp
  );
  const hubLoginUrl = options?.hubLoginUrl ?? (options?.baseUrl === void 0 ? CLOUD_PRODUCTION_HUB_LOGIN_URL : "");
  return {
    mode: "cloud",
    baseUrl,
    hubLoginUrl: hubLoginUrl && validateHttpUrl(hubLoginUrl, "Hub login URL", allowHttp)
  };
}
function validateHttpUrl(raw, label, allowHttp) {
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new SandboxError(`${label} "${raw}" is not a valid URL`);
  }
  const validScheme = allowHttp ? parsed.protocol === "https:" || parsed.protocol === "http:" : parsed.protocol === "https:";
  if (!validScheme || !parsed.host || parsed.username || parsed.password || parsed.search || parsed.hash) {
    const schemeDesc = allowHttp ? "http or https" : "https";
    throw new SandboxError(
      `${label} "${raw}" must be an absolute ${schemeDesc} URL without user info, query, or fragment`
    );
  }
  return raw.replace(/\/+$/, "");
}
var execFileAsync = promisify(execFile);
function parseJwtExpiry(token) {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) {
    return void 0;
  }
  try {
    const json = Buffer.from(parts[1], "base64url").toString("utf8");
    const payload = JSON.parse(json);
    if (typeof payload.exp === "number" && Number.isFinite(payload.exp) && payload.exp > 0) {
      return new Date(payload.exp * 1e3);
    }
  } catch {
  }
  return void 0;
}
function staticToken(value) {
  const parsed = { value, expiry: parseJwtExpiry(value) };
  return {
    async getToken() {
      return parsed;
    }
  };
}
function patToken(username, pat, hubLoginUrl, fetchImpl = globalThis.fetch) {
  if (!username || !pat) {
    throw new SandboxError("PAT authentication needs a username and a PAT");
  }
  if (!hubLoginUrl) {
    throw new SandboxError(
      "PAT authentication needs a Hub login URL: pass hubLoginUrl"
    );
  }
  return {
    async getToken(signal) {
      signal?.throwIfAborted();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3e4);
      const onCallerAbort = () => controller.abort(signal?.reason);
      signal?.addEventListener("abort", onCallerAbort, { once: true });
      const failed = (detail, cause) => {
        signal?.throwIfAborted();
        throw new SandboxError(detail, { cause });
      };
      try {
        let res;
        try {
          res = await fetchImpl(hubLoginUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              "User-Agent": USER_AGENT
            },
            body: JSON.stringify({ identifier: username, secret: pat }),
            redirect: "manual",
            signal: controller.signal
          });
        } catch (cause) {
          return failed(
            `Docker Hub login: ${controller.signal.aborted ? "timed out after 30s" : cause.message}`,
            cause
          );
        }
        if (res.status !== 200) {
          throw new SandboxError(
            `Docker Hub login failed with status ${res.status}`
          );
        }
        let read;
        try {
          read = await readLimited(res, MAX_ANSWER_BYTES);
        } catch (cause) {
          return failed("Could not decode the Docker Hub login answer", cause);
        }
        const { bytes, truncated } = read;
        if (truncated)
          throw new SandboxError(
            `Docker Hub login answer exceeds the SDK's ${MAX_ANSWER_BYTES}-byte limit`
          );
        let body;
        try {
          body = JSON.parse(Buffer.from(bytes).toString("utf8"));
        } catch (cause) {
          throw new SandboxError(
            "Could not decode the Docker Hub login answer",
            {
              cause
            }
          );
        }
        if (typeof body?.access_token !== "string" || !body.access_token) {
          throw new SandboxError(
            "Docker Hub login response did not contain an access token"
          );
        }
        const value = body.access_token;
        return { value, expiry: parseJwtExpiry(value) };
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", onCallerAbort);
      }
    }
  };
}
var jsonBodySerializer = {
  bodySerializer: (body) => JSON.stringify(body, (_key, value) => typeof value === "bigint" ? value.toString() : value)
};
var extraPrefixesMap = {
  $body_: "body",
  $headers_: "headers",
  $path_: "path",
  $query_: "query"
};
var extraPrefixes = Object.entries(extraPrefixesMap);
function createSseClient({
  onRequest,
  onSseError,
  onSseEvent,
  responseTransformer,
  responseValidator,
  sseDefaultRetryDelay,
  sseMaxRetryAttempts,
  sseMaxRetryDelay,
  sseSleepFn,
  url,
  ...options
}) {
  let lastEventId;
  const sleep3 = sseSleepFn ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const createStream = async function* () {
    let retryDelay = sseDefaultRetryDelay ?? 3e3;
    let attempt = 0;
    const signal = options.signal ?? new AbortController().signal;
    while (true) {
      if (signal.aborted) break;
      attempt++;
      const headers = options.headers instanceof Headers ? options.headers : new Headers(options.headers);
      if (lastEventId !== void 0) {
        headers.set("Last-Event-ID", lastEventId);
      }
      try {
        const requestInit = {
          redirect: "follow",
          ...options,
          body: options.serializedBody,
          headers,
          signal
        };
        let request = new Request(url, requestInit);
        if (onRequest) {
          request = await onRequest(url, requestInit);
        }
        const _fetch = options.fetch ?? globalThis.fetch;
        const response = await _fetch(request);
        if (!response.ok) throw new Error(`SSE failed: ${response.status} ${response.statusText}`);
        if (!response.body) throw new Error("No body in SSE response");
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        const abortHandler = () => {
          try {
            reader.cancel();
          } catch {
          }
        };
        signal.addEventListener("abort", abortHandler);
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += value;
            buffer = buffer.replace(/\r\n?/g, "\n");
            const chunks = buffer.split("\n\n");
            buffer = chunks.pop() ?? "";
            for (const chunk of chunks) {
              const lines = chunk.split("\n");
              const dataLines = [];
              let eventName;
              for (const line of lines) {
                if (line.startsWith("data:")) {
                  dataLines.push(line.replace(/^data:\s*/, ""));
                } else if (line.startsWith("event:")) {
                  eventName = line.replace(/^event:\s*/, "");
                } else if (line.startsWith("id:")) {
                  lastEventId = line.replace(/^id:\s*/, "");
                } else if (line.startsWith("retry:")) {
                  const parsed = Number.parseInt(line.replace(/^retry:\s*/, ""), 10);
                  if (!Number.isNaN(parsed)) {
                    retryDelay = parsed;
                  }
                }
              }
              let data;
              let parsedJson = false;
              if (dataLines.length) {
                const rawData = dataLines.join("\n");
                try {
                  data = JSON.parse(rawData);
                  parsedJson = true;
                } catch {
                  data = rawData;
                }
              }
              if (parsedJson) {
                if (responseValidator) {
                  await responseValidator(data);
                }
                if (responseTransformer) {
                  data = await responseTransformer(data);
                }
              }
              onSseEvent?.({
                data,
                event: eventName,
                id: lastEventId,
                retry: retryDelay
              });
              if (dataLines.length) {
                yield data;
              }
            }
          }
        } finally {
          signal.removeEventListener("abort", abortHandler);
          reader.releaseLock();
        }
        break;
      } catch (error) {
        onSseError?.(error);
        if (sseMaxRetryAttempts !== void 0 && attempt >= sseMaxRetryAttempts) {
          break;
        }
        const backoff = Math.min(retryDelay * 2 ** (attempt - 1), sseMaxRetryDelay ?? 3e4);
        await sleep3(backoff);
      }
    }
  };
  const stream = createStream();
  return { stream };
}
var separatorArrayExplode = (style) => {
  switch (style) {
    case "label":
      return ".";
    case "matrix":
      return ";";
    case "simple":
      return ",";
    default:
      return "&";
  }
};
var separatorArrayNoExplode = (style) => {
  switch (style) {
    case "form":
      return ",";
    case "pipeDelimited":
      return "|";
    case "spaceDelimited":
      return "%20";
    default:
      return ",";
  }
};
var separatorObjectExplode = (style) => {
  switch (style) {
    case "label":
      return ".";
    case "matrix":
      return ";";
    case "simple":
      return ",";
    default:
      return "&";
  }
};
var serializeArrayParam = ({
  allowReserved,
  explode,
  name,
  style,
  value
}) => {
  if (!explode) {
    const joinedValues2 = (allowReserved ? value : value.map((v) => encodeURIComponent(v))).join(separatorArrayNoExplode(style));
    switch (style) {
      case "label":
        return `.${joinedValues2}`;
      case "matrix":
        return `;${name}=${joinedValues2}`;
      case "simple":
        return joinedValues2;
      default:
        return `${name}=${joinedValues2}`;
    }
  }
  const separator = separatorArrayExplode(style);
  const joinedValues = value.map((v) => {
    if (style === "label" || style === "simple") {
      return allowReserved ? v : encodeURIComponent(v);
    }
    return serializePrimitiveParam({
      allowReserved,
      name,
      value: v
    });
  }).join(separator);
  return style === "label" || style === "matrix" ? separator + joinedValues : joinedValues;
};
var serializePrimitiveParam = ({
  allowReserved,
  name,
  value
}) => {
  if (value === void 0 || value === null) {
    return "";
  }
  if (typeof value === "object") {
    throw new Error(
      "Deeply-nested arrays/objects aren\u2019t supported. Provide your own `querySerializer()` to handle these."
    );
  }
  return `${name}=${allowReserved ? value : encodeURIComponent(value)}`;
};
var serializeObjectParam = ({
  allowReserved,
  explode,
  name,
  style,
  value,
  valueOnly
}) => {
  if (value instanceof Date) {
    return valueOnly ? value.toISOString() : `${name}=${value.toISOString()}`;
  }
  if (style !== "deepObject" && !explode) {
    let values = [];
    Object.entries(value).forEach(([key, v]) => {
      values = [...values, key, allowReserved ? v : encodeURIComponent(v)];
    });
    const joinedValues2 = values.join(",");
    switch (style) {
      case "form":
        return `${name}=${joinedValues2}`;
      case "label":
        return `.${joinedValues2}`;
      case "matrix":
        return `;${name}=${joinedValues2}`;
      default:
        return joinedValues2;
    }
  }
  const separator = separatorObjectExplode(style);
  const joinedValues = Object.entries(value).map(
    ([key, v]) => serializePrimitiveParam({
      allowReserved,
      name: style === "deepObject" ? `${name}[${key}]` : key,
      value: v
    })
  ).join(separator);
  return style === "label" || style === "matrix" ? separator + joinedValues : joinedValues;
};
var PATH_PARAM_RE = /\{[^{}]+\}/g;
var defaultPathSerializer = ({ path, url: _url }) => {
  let url = _url;
  const matches = _url.match(PATH_PARAM_RE);
  if (matches) {
    for (const match of matches) {
      let explode = false;
      let name = match.substring(1, match.length - 1);
      let style = "simple";
      if (name.endsWith("*")) {
        explode = true;
        name = name.substring(0, name.length - 1);
      }
      if (name.startsWith(".")) {
        name = name.substring(1);
        style = "label";
      } else if (name.startsWith(";")) {
        name = name.substring(1);
        style = "matrix";
      }
      const value = path[name];
      if (value === void 0 || value === null) {
        continue;
      }
      if (Array.isArray(value)) {
        url = url.replace(match, serializeArrayParam({ explode, name, style, value }));
        continue;
      }
      if (typeof value === "object") {
        url = url.replace(
          match,
          serializeObjectParam({
            explode,
            name,
            style,
            value,
            valueOnly: true
          })
        );
        continue;
      }
      if (style === "matrix") {
        url = url.replace(
          match,
          `;${serializePrimitiveParam({
            name,
            value
          })}`
        );
        continue;
      }
      const replaceValue = encodeURIComponent(
        style === "label" ? `.${value}` : value
      );
      url = url.replace(match, replaceValue);
    }
  }
  return url;
};
var getUrl = ({
  baseUrl,
  path,
  query,
  querySerializer,
  url: _url
}) => {
  const pathUrl = _url.startsWith("/") ? _url : `/${_url}`;
  let url = (baseUrl ?? "") + pathUrl;
  if (path) {
    url = defaultPathSerializer({ path, url });
  }
  let search = query ? querySerializer(query) : "";
  if (search.startsWith("?")) {
    search = search.substring(1);
  }
  if (search) {
    url += `?${search}`;
  }
  return url;
};
function getValidRequestBody(options) {
  const hasBody = options.body !== void 0;
  const isSerializedBody = hasBody && options.bodySerializer;
  if (isSerializedBody) {
    if ("serializedBody" in options) {
      const hasSerializedBody = options.serializedBody !== void 0 && options.serializedBody !== "";
      return hasSerializedBody ? options.serializedBody : null;
    }
    return options.body !== "" ? options.body : null;
  }
  if (hasBody) {
    return options.body;
  }
  return void 0;
}
var getAuthToken = async (auth, callback) => {
  const token = typeof callback === "function" ? await callback(auth) : callback;
  if (!token) {
    return;
  }
  if (auth.scheme === "bearer") {
    return `Bearer ${token}`;
  }
  if (auth.scheme === "basic") {
    return `Basic ${btoa(token)}`;
  }
  return token;
};
var createQuerySerializer = ({
  parameters = {},
  ...args
} = {}) => {
  const querySerializer = (queryParams) => {
    const search = [];
    if (queryParams && typeof queryParams === "object") {
      for (const name in queryParams) {
        const value = queryParams[name];
        if (value === void 0 || value === null) {
          continue;
        }
        const options = parameters[name] || args;
        if (Array.isArray(value)) {
          const serializedArray = serializeArrayParam({
            allowReserved: options.allowReserved,
            explode: true,
            name,
            style: "form",
            value,
            ...options.array
          });
          if (serializedArray) search.push(serializedArray);
        } else if (typeof value === "object") {
          const serializedObject = serializeObjectParam({
            allowReserved: options.allowReserved,
            explode: true,
            name,
            style: "deepObject",
            value,
            ...options.object
          });
          if (serializedObject) search.push(serializedObject);
        } else {
          const serializedPrimitive = serializePrimitiveParam({
            allowReserved: options.allowReserved,
            name,
            value
          });
          if (serializedPrimitive) search.push(serializedPrimitive);
        }
      }
    }
    return search.join("&");
  };
  return querySerializer;
};
var getParseAs = (contentType) => {
  if (!contentType) {
    return "stream";
  }
  const cleanContent = contentType.split(";")[0]?.trim();
  if (!cleanContent) {
    return;
  }
  if (cleanContent.startsWith("application/json") || cleanContent.endsWith("+json")) {
    return "json";
  }
  if (cleanContent === "multipart/form-data") {
    return "formData";
  }
  if (["application/", "audio/", "image/", "video/"].some((type) => cleanContent.startsWith(type))) {
    return "blob";
  }
  if (cleanContent.startsWith("text/")) {
    return "text";
  }
  return;
};
var checkForExistence = (options, name) => {
  if (!name) {
    return false;
  }
  if (options.headers.has(name) || options.query?.[name] || options.headers.get("Cookie")?.includes(`${name}=`)) {
    return true;
  }
  return false;
};
async function setAuthParams(options) {
  for (const auth of options.security ?? []) {
    if (checkForExistence(options, auth.name)) {
      continue;
    }
    const token = await getAuthToken(auth, options.auth);
    if (!token) {
      continue;
    }
    const name = auth.name ?? "Authorization";
    switch (auth.in) {
      case "query":
        if (!options.query) {
          options.query = {};
        }
        options.query[name] = token;
        break;
      case "cookie":
        options.headers.append("Cookie", `${name}=${token}`);
        break;
      case "header":
      default:
        options.headers.set(name, token);
        break;
    }
  }
}
var buildUrl = (options) => getUrl({
  baseUrl: options.baseUrl,
  path: options.path,
  query: options.query,
  querySerializer: typeof options.querySerializer === "function" ? options.querySerializer : createQuerySerializer(options.querySerializer),
  url: options.url
});
var mergeConfigs = (a, b) => {
  const config = { ...a, ...b };
  if (config.baseUrl?.endsWith("/")) {
    config.baseUrl = config.baseUrl.substring(0, config.baseUrl.length - 1);
  }
  config.headers = mergeHeaders(a.headers, b.headers);
  return config;
};
var headersEntries = (headers) => {
  const entries = [];
  headers.forEach((value, key) => {
    entries.push([key, value]);
  });
  return entries;
};
var mergeHeaders = (...headers) => {
  const mergedHeaders = new Headers();
  for (const header of headers) {
    if (!header) {
      continue;
    }
    const iterator = header instanceof Headers ? headersEntries(header) : Object.entries(header);
    for (const [key, value] of iterator) {
      if (value === null) {
        mergedHeaders.delete(key);
      } else if (Array.isArray(value)) {
        for (const v of value) {
          mergedHeaders.append(key, v);
        }
      } else if (value !== void 0) {
        mergedHeaders.set(
          key,
          typeof value === "object" ? JSON.stringify(value) : value
        );
      }
    }
  }
  return mergedHeaders;
};
var Interceptors = class {
  fns = [];
  clear() {
    this.fns = [];
  }
  eject(id) {
    const index = this.getInterceptorIndex(id);
    if (this.fns[index]) {
      this.fns[index] = null;
    }
  }
  exists(id) {
    const index = this.getInterceptorIndex(id);
    return Boolean(this.fns[index]);
  }
  getInterceptorIndex(id) {
    if (typeof id === "number") {
      return this.fns[id] ? id : -1;
    }
    return this.fns.indexOf(id);
  }
  update(id, fn) {
    const index = this.getInterceptorIndex(id);
    if (this.fns[index]) {
      this.fns[index] = fn;
      return id;
    }
    return false;
  }
  use(fn) {
    this.fns.push(fn);
    return this.fns.length - 1;
  }
};
var createInterceptors = () => ({
  error: new Interceptors(),
  request: new Interceptors(),
  response: new Interceptors()
});
var defaultQuerySerializer = createQuerySerializer({
  allowReserved: false,
  array: {
    explode: true,
    style: "form"
  },
  object: {
    explode: true,
    style: "deepObject"
  }
});
var defaultHeaders = {
  "Content-Type": "application/json"
};
var createConfig = (override = {}) => ({
  ...jsonBodySerializer,
  headers: defaultHeaders,
  parseAs: "auto",
  querySerializer: defaultQuerySerializer,
  ...override
});
var createClient = (config = {}) => {
  let _config = mergeConfigs(createConfig(), config);
  const getConfig = () => ({ ..._config });
  const setConfig = (config2) => {
    _config = mergeConfigs(_config, config2);
    return getConfig();
  };
  const interceptors = createInterceptors();
  const beforeRequest = async (options) => {
    const opts = {
      ..._config,
      ...options,
      fetch: options.fetch ?? _config.fetch ?? globalThis.fetch,
      headers: mergeHeaders(_config.headers, options.headers),
      serializedBody: void 0
    };
    if (opts.security) {
      await setAuthParams(opts);
    }
    if (opts.requestValidator) {
      await opts.requestValidator(opts);
    }
    if (opts.body !== void 0 && opts.bodySerializer) {
      opts.serializedBody = opts.bodySerializer(opts.body);
    }
    if (opts.body === void 0 || opts.serializedBody === "") {
      opts.headers.delete("Content-Type");
    }
    const resolvedOpts = opts;
    const url = buildUrl(resolvedOpts);
    return { opts: resolvedOpts, url };
  };
  const request = async (options) => {
    const throwOnError = options.throwOnError ?? _config.throwOnError;
    const responseStyle = options.responseStyle ?? _config.responseStyle;
    let request2;
    let response;
    try {
      const { opts, url } = await beforeRequest(options);
      const requestInit = {
        redirect: "follow",
        ...opts,
        body: getValidRequestBody(opts)
      };
      request2 = new Request(url, requestInit);
      for (const fn of interceptors.request.fns) {
        if (fn) {
          request2 = await fn(request2, opts);
        }
      }
      const _fetch = opts.fetch;
      response = await _fetch(request2);
      for (const fn of interceptors.response.fns) {
        if (fn) {
          response = await fn(response, request2, opts);
        }
      }
      const result = {
        request: request2,
        response
      };
      if (response.ok) {
        const parseAs = (opts.parseAs === "auto" ? getParseAs(response.headers.get("Content-Type")) : opts.parseAs) ?? "json";
        if (response.status === 204 || response.headers.get("Content-Length") === "0") {
          let emptyData;
          switch (parseAs) {
            case "arrayBuffer":
            case "blob":
            case "text":
              emptyData = await response[parseAs]();
              break;
            case "formData":
              emptyData = new FormData();
              break;
            case "stream":
              emptyData = response.body;
              break;
            case "json":
            default:
              emptyData = {};
              break;
          }
          return opts.responseStyle === "data" ? emptyData : {
            data: emptyData,
            ...result
          };
        }
        let data;
        switch (parseAs) {
          case "arrayBuffer":
          case "blob":
          case "formData":
          case "text":
            data = await response[parseAs]();
            break;
          case "json": {
            const text = await response.text();
            data = text ? JSON.parse(text) : {};
            break;
          }
          case "stream":
            return opts.responseStyle === "data" ? response.body : {
              data: response.body,
              ...result
            };
        }
        if (parseAs === "json") {
          if (opts.responseValidator) {
            await opts.responseValidator(data);
          }
          if (opts.responseTransformer) {
            data = await opts.responseTransformer(data);
          }
        }
        return opts.responseStyle === "data" ? data : {
          data,
          ...result
        };
      }
      const textError = await response.text();
      let jsonError;
      try {
        jsonError = JSON.parse(textError);
      } catch {
      }
      throw jsonError ?? textError;
    } catch (error) {
      let finalError = error;
      for (const fn of interceptors.error.fns) {
        if (fn) {
          finalError = await fn(finalError, response, request2, options);
        }
      }
      finalError = finalError || {};
      if (throwOnError) {
        throw finalError;
      }
      return responseStyle === "data" ? void 0 : {
        error: finalError,
        request: request2,
        response
      };
    }
  };
  const makeMethodFn = (method) => (options) => request({ ...options, method });
  const makeSseFn = (method) => async (options) => {
    const { opts, url } = await beforeRequest(options);
    return createSseClient({
      ...opts,
      body: opts.body,
      method,
      onRequest: async (url2, init) => {
        let request2 = new Request(url2, init);
        for (const fn of interceptors.request.fns) {
          if (fn) {
            request2 = await fn(request2, opts);
          }
        }
        return request2;
      },
      serializedBody: getValidRequestBody(opts),
      url
    });
  };
  const _buildUrl = (options) => buildUrl({ ..._config, ...options });
  return {
    buildUrl: _buildUrl,
    connect: makeMethodFn("CONNECT"),
    delete: makeMethodFn("DELETE"),
    get: makeMethodFn("GET"),
    getConfig,
    head: makeMethodFn("HEAD"),
    interceptors,
    options: makeMethodFn("OPTIONS"),
    patch: makeMethodFn("PATCH"),
    post: makeMethodFn("POST"),
    put: makeMethodFn("PUT"),
    request,
    setConfig,
    sse: {
      connect: makeSseFn("CONNECT"),
      delete: makeSseFn("DELETE"),
      get: makeSseFn("GET"),
      head: makeSseFn("HEAD"),
      options: makeSseFn("OPTIONS"),
      patch: makeSseFn("PATCH"),
      post: makeSseFn("POST"),
      put: makeSseFn("PUT"),
      trace: makeSseFn("TRACE")
    },
    trace: makeMethodFn("TRACE")
  };
};
var client = createClient(createConfig({ baseUrl: "/" }));
var listVolumes = (options) => (options?.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/volumes",
  ...options
});
var createVolume = (options) => (options.client ?? client).post({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/volumes",
  ...options,
  headers: {
    "Content-Type": "application/json",
    ...options.headers
  }
});
var deleteVolume = (options) => (options.client ?? client).delete({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/volumes/{volume_id}",
  ...options
});
var getVolume = (options) => (options.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/volumes/{volume_id}",
  ...options
});
var updateVolume = (options) => (options.client ?? client).patch({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/volumes/{volume_id}",
  ...options,
  headers: {
    "Content-Type": "application/merge-patch+json",
    ...options.headers
  }
});
var resolveKits = (options) => (options.client ?? client).post({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/kits/resolve",
  ...options,
  headers: {
    "Content-Type": "application/json",
    ...options.headers
  }
});
var listPorts = (options) => (options.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}/ports",
  ...options
});
var createPort = (options) => (options.client ?? client).post({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}/ports",
  ...options,
  headers: {
    "Content-Type": "application/json",
    ...options.headers
  }
});
var deletePort = (options) => (options.client ?? client).delete({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}/ports/{port_number}",
  ...options
});
var getPort = (options) => (options.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}/ports/{port_number}",
  ...options
});
var getNetworkPolicy = (options) => (options.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}/network-policy",
  ...options
});
var listPolicyLogs = (options) => (options?.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/policy-logs",
  ...options
});
var listPolicies = (options) => (options?.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/policies",
  ...options
});
var createPolicy = (options) => (options.client ?? client).post({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/policies",
  ...options,
  headers: {
    "Content-Type": "application/json",
    ...options.headers
  }
});
var deletePolicy = (options) => (options.client ?? client).delete({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/policies/{policy_id}",
  ...options
});
var getPolicy = (options) => (options.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/policies/{policy_id}",
  ...options
});
var updatePolicy = (options) => (options.client ?? client).patch({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/policies/{policy_id}",
  ...options,
  headers: {
    "Content-Type": "application/merge-patch+json",
    ...options.headers
  }
});
var listSandboxPolicyLogs = (options) => (options.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}/policy-logs",
  ...options
});
var getFeatures = (options) => (options?.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/features",
  ...options
});
var getOperation = (options) => (options.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/operations/{operation_id}",
  ...options
});
var listSandboxes = (options) => (options?.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes",
  ...options
});
var createSandbox = (options) => (options.client ?? client).post({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes",
  ...options,
  headers: {
    "Content-Type": "application/json",
    ...options.headers
  }
});
var deleteSandbox = (options) => (options.client ?? client).delete({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}",
  ...options
});
var getSandbox = (options) => (options.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}",
  ...options
});
var updateSandbox = (options) => (options.client ?? client).patch({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}",
  ...options,
  headers: {
    "Content-Type": "application/merge-patch+json",
    ...options.headers
  }
});
var startSandbox = (options) => (options.client ?? client).post({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}/start",
  ...options,
  headers: {
    "Content-Type": "application/json",
    ...options.headers
  }
});
var stopSandbox = (options) => (options.client ?? client).post({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}/stop",
  ...options,
  headers: {
    "Content-Type": "application/json",
    ...options.headers
  }
});
var renewSandboxTimeout = (options) => (options.client ?? client).post({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}/renew-timeout",
  ...options,
  headers: {
    "Content-Type": "application/json",
    ...options.headers
  }
});
var listProcesses = (options) => (options.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}/processes",
  ...options
});
var startProcess = (options) => (options.client ?? client).post({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}/processes",
  ...options,
  headers: {
    "Content-Type": "application/json",
    ...options.headers
  }
});
var getProcess = (options) => (options.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}/processes/{process_id}",
  ...options
});
var getProcessOutput = (options) => (options.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}/processes/{process_id}/output",
  ...options
});
var signalProcess = (options) => (options.client ?? client).post({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/sandboxes/{sandbox_id}/processes/{process_id}/signal",
  ...options,
  headers: {
    "Content-Type": "application/json",
    ...options.headers
  }
});
var listSecrets = (options) => (options?.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/secrets",
  ...options
});
var createSecret = (options) => (options.client ?? client).post({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/secrets",
  ...options,
  headers: {
    "Content-Type": "application/json",
    ...options.headers
  }
});
var deleteSecret = (options) => (options.client ?? client).delete({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/secrets/{secret_id}",
  ...options
});
var getSecret = (options) => (options.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/secrets/{secret_id}",
  ...options
});
var replaceSecret = (options) => (options.client ?? client).put({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/secrets/{secret_id}",
  ...options,
  headers: {
    "Content-Type": "application/json",
    ...options.headers
  }
});
var getSecretApprovedDomains = (options) => (options.client ?? client).get({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/secrets/{secret_id}/approved-domains",
  ...options
});
var replaceSecretApprovedDomains = (options) => (options.client ?? client).put({
  security: [{ scheme: "bearer", type: "http" }],
  url: "/v0/secrets/{secret_id}/approved-domains",
  ...options,
  headers: {
    "Content-Type": "application/json",
    ...options.headers
  }
});
function defaultRetryPolicy() {
  return { maxAttempts: 4, delayMs: 1e3, maxDelayMs: 3e4 };
}
function resolveRetryPolicy(options) {
  const defaults2 = defaultRetryPolicy();
  const {
    maxAttempts = defaults2.maxAttempts,
    delayMs = defaults2.delayMs,
    maxDelayMs = defaults2.maxDelayMs
  } = options ?? {};
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1) {
    throw new SandboxError("retry.maxAttempts must be a positive integer");
  }
  for (const [name, value] of Object.entries({ delayMs, maxDelayMs })) {
    if (!Number.isFinite(value) || value < 0) {
      throw new SandboxError(
        `retry.${name} must be a finite, non-negative number`
      );
    }
  }
  return { maxAttempts, delayMs, maxDelayMs };
}
function parseRetryAfterMs(headerValue, nowMs = Date.now()) {
  if (!headerValue) return void 0;
  const trimmed = headerValue.trim();
  if (!trimmed) return void 0;
  if (/^\d+$/.test(trimmed)) {
    const seconds = Number(trimmed);
    if (Number.isFinite(seconds) && seconds >= 0) {
      return seconds * 1e3;
    }
    return void 0;
  }
  const parsedDate = Date.parse(trimmed);
  if (Number.isFinite(parsedDate)) {
    return Math.max(0, parsedDate - nowMs);
  }
  return void 0;
}
function sleepWithSignal(ms, signal) {
  if (signal?.aborted) {
    return Promise.reject(
      signal.reason ?? new DOMException("Aborted", "AbortError")
    );
  }
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason ?? new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
function redactEchoes(values) {
  const forms = /* @__PURE__ */ new Set();
  for (const value of values) {
    if (!value) continue;
    forms.add(value);
    const json = JSON.stringify(value).slice(1, -1);
    forms.add(json);
    forms.add(json.replace(/[\u2028\u2029]/g, unicodeEscape));
    forms.add(json.replace(/[<>&\u2028\u2029]/g, unicodeEscape));
  }
  const ordered = [...forms].sort((a, b) => b.length - a.length);
  return (text) => {
    for (const form2 of ordered) text = text.replaceAll(form2, "[REDACTED]");
    return text;
  };
}
function unicodeEscape(char) {
  return `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`;
}
var DIAL_TIMEOUT_MS = 3e4;
var connected = /* @__PURE__ */ new WeakSet();
function connectLocalDaemon(address) {
  const socket = net.createConnection(address);
  const timer = setTimeout(() => {
    socket.destroy(
      Object.assign(new Error("dial timed out after 30s"), {
        code: "ETIMEDOUT"
      })
    );
  }, DIAL_TIMEOUT_MS);
  timer.unref();
  socket.once("connect", () => {
    connected.add(socket);
    clearTimeout(timer);
  });
  socket.once("close", () => clearTimeout(timer));
  return socket;
}
function localDaemonError(address, socket, error) {
  if (socket && connected.has(socket)) return error;
  const code = error?.code;
  if (code === "ENOENT" || code === "ECONNREFUSED")
    return new SandboxError(
      `The local daemon is not running at ${address} (start it or pass socketPath)`,
      { cause: error }
    );
  return new SandboxError(
    `Could not connect to the local daemon at ${address}`,
    { cause: error }
  );
}
function createUnixSocketFetch(socketPath) {
  const agent = new http.Agent({ keepAlive: true });
  agent.createConnection = () => connectLocalDaemon(socketPath);
  return async function unixFetch(input, init) {
    const request = input instanceof Request && !init ? input : new Request(input, init);
    const url = new URL(request.url);
    const path = url.pathname + url.search;
    const headers = {};
    request.headers.forEach((value, key) => {
      headers[key] = value;
    });
    const bodyBuffer = request.body !== null ? Buffer.from(await request.arrayBuffer()) : void 0;
    if (bodyBuffer !== void 0 && !headers["content-length"]) {
      headers["content-length"] = String(bodyBuffer.byteLength);
    }
    return new Promise((resolve, reject) => {
      if (request.signal.aborted) {
        reject(
          request.signal.reason ?? new DOMException("Aborted", "AbortError")
        );
        return;
      }
      const req = http.request(
        {
          agent,
          method: request.method,
          path,
          headers
        },
        (res) => {
          const status = res.statusCode ?? 500;
          const resHeaders = new Headers();
          for (const [key, val] of Object.entries(res.headers)) {
            if (val === void 0) continue;
            if (Array.isArray(val)) {
              for (const v of val) resHeaders.append(key, v);
            } else {
              resHeaders.set(key, val);
            }
          }
          res.once("close", cleanup);
          const isNullBody = status === 204 || status === 205 || status === 304;
          if (isNullBody) res.resume();
          resolve(
            new Response(
              isNullBody ? null : Readable.toWeb(res),
              {
                status,
                statusText: res.statusMessage ?? "",
                headers: resHeaders
              }
            )
          );
        }
      );
      const onAbort = () => {
        const reason = request.signal.reason ?? new DOMException("Aborted", "AbortError");
        req.destroy(
          reason instanceof Error ? reason : new Error(String(reason))
        );
        reject(reason);
      };
      const cleanup = () => {
        request.signal.removeEventListener("abort", onAbort);
      };
      request.signal.addEventListener("abort", onAbort, { once: true });
      req.on("error", (err) => {
        cleanup();
        reject(localDaemonError(socketPath, req.socket, err));
      });
      if (bodyBuffer !== void 0) {
        req.write(bodyBuffer);
      }
      req.end();
    });
  };
}
var IDEMPOTENCY_KEY_RE = /^[A-Za-z0-9._:-]{1,128}$/;
function resolveIdempotencyKey(provided) {
  if (!provided) {
    return randomUUID();
  }
  if (!IDEMPOTENCY_KEY_RE.test(provided)) {
    throw new SandboxError(
      `Invalid idempotencyKey "${provided}": must match ${IDEMPOTENCY_KEY_RE.source}`
    );
  }
  return provided;
}
function resolveReplayKey(action, entry, key) {
  if (entry?.replay !== "unsupported") return resolveIdempotencyKey(key);
  if (key) throw new NotSupportedError(action, "Idempotency-Key");
  return void 0;
}
function extractETag(response, bodyEtag) {
  const header = response.headers.get("etag");
  if (header) {
    const trimmed = header.trim();
    const unquoted = trimmed.replace(/^W\//, "").replace(/^"/, "").replace(/"$/, "");
    if (unquoted) return unquoted;
  }
  return bodyEtag;
}
function formatIfMatch(etag) {
  const clean = etag.replace(/^W\//, "").replace(/^"/, "").replace(/"$/, "");
  return `"${clean}"`;
}
function decodeEnvelope(body) {
  const envelope = body;
  const code = envelope?.error?.code;
  return typeof code === "string" && code.trim() ? envelope ?? void 0 : void 0;
}
async function shouldRetry(response) {
  if (response.status !== 429) return response.status === 503;
  const body = await response.clone().json().catch(() => void 0);
  return decodeEnvelope(body)?.error?.details?.reason === "RATE_LIMITED";
}
var sentCalls = /* @__PURE__ */ new WeakMap();
function requestPath(url, baseUrl) {
  const path = new URL(url).pathname;
  const base = new URL(baseUrl).pathname.replace(/\/$/, "");
  return base && path.startsWith(`${base}/`) ? path.slice(base.length) : path;
}
function redactApiError(error, values) {
  if (!(error instanceof SandboxApiError) || !values?.some(Boolean))
    return error;
  return error.redacted(redactEchoes(values));
}
function toSandboxApiError(response, errorBody, idempotencyKey, sensitiveValues) {
  const requestId = response.headers.get("x-request-id") || sentCalls.get(response)?.requestId;
  const envelope = decodeEnvelope(errorBody);
  const code = envelope?.error?.code;
  const message = envelope?.error?.message;
  const statusText = STATUS_CODES2[response.status] ?? `HTTP ${response.status}`;
  const details = envelope?.error?.details;
  const sent = sentCalls.get(response);
  const error = new SandboxApiError({
    method: sent?.method,
    path: sent?.path,
    statusCode: response.status,
    code,
    reason: details?.reason,
    message: typeof message === "string" ? message : statusText,
    requestId,
    idempotencyKey,
    details,
    info: typeof envelope?._info === "string" ? envelope._info : void 0
  });
  return redactApiError(error, sensitiveValues);
}
async function boundAnswer(response, limit) {
  if (response.body === null) return response;
  const { status, statusText, headers } = response;
  let read;
  try {
    read = await readLimited(response, limit);
  } catch (error) {
    if (!response.ok)
      return new Response(null, { status, statusText, headers });
    throw error;
  }
  if (read.truncated && response.ok)
    throw new Error(`the answer exceeds the SDK's ${limit}-byte limit`);
  return new Response(read.bytes, { status, statusText, headers });
}
var HttpTransport = class {
  client;
  largeAnswerClient;
  target;
  tokenCache;
  retryPolicy;
  baseFetch;
  constructor(options) {
    this.target = options.target;
    this.tokenCache = options.tokenCache;
    this.retryPolicy = resolveRetryPolicy(options.retryPolicy);
    if (options.fetch) {
      this.baseFetch = options.fetch;
    } else if (options.target.mode === "local" && options.target.socketPath) {
      this.baseFetch = createUnixSocketFetch(options.target.socketPath);
    } else {
      this.baseFetch = globalThis.fetch.bind(globalThis);
    }
    const restClient = (answerLimit) => createClient({
      baseUrl: options.target.baseUrl,
      fetch: (input, init) => this.sendWithRetries(
        input instanceof Request && !init ? input : new Request(input, init),
        answerLimit
      )
    });
    this.client = restClient(MAX_ANSWER_BYTES);
    this.largeAnswerClient = restClient(LARGE_ANSWER_BYTES);
  }
  /** For JSON operations; callers with special status or redaction rules use request directly. */
  async json(operation, key, settings) {
    const { data, error, response } = await this.request(operation, settings);
    if (error !== void 0 || !data)
      throw toSandboxApiError(response, error, key);
    return { data, response };
  }
  async request(operation, settings) {
    const result = await operation(
      settings?.largeAnswer ? this.largeAnswerClient : this.client
    );
    const { data, error, response } = result;
    if (!response) throw error;
    if (response.ok && error !== void 0) {
      const call = sentCalls.get(response);
      throw new SandboxError(
        `${call?.method} ${call?.path} (request id ${call?.requestId}): decode answer: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error }
      );
    }
    return { data, error, response };
  }
  async sendWithRetries(baseRequest, answerLimit) {
    const method = baseRequest.method.toUpperCase();
    const signal = baseRequest.signal;
    const url = baseRequest.url;
    const baseHeaders = new Headers(baseRequest.headers);
    const bodyBytes = baseRequest.body !== null ? new Uint8Array(await baseRequest.arrayBuffer()) : void 0;
    const hasIdempotencyKey = baseHeaders.has("idempotency-key");
    const retryableTransport = method === "GET" || method === "HEAD" || hasIdempotencyKey;
    const { maxAttempts } = this.retryPolicy;
    let retriedAuth = false;
    const path = requestPath(url, this.target.baseUrl);
    const failedAttempt = async (error, requestId, attempt) => {
      if (signal.aborted) throw error;
      if (!retryableTransport || attempt >= maxAttempts)
        throw new SandboxError(
          `${method} ${path} (request id ${requestId}): ${error instanceof Error ? error.message : String(error)}`,
          { cause: error }
        );
      await sleepWithSignal(this.retryPolicy.delayMs, signal);
    };
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (signal.aborted) {
        throw signal.reason ?? new DOMException("Aborted", "AbortError");
      }
      const headers = new Headers(baseHeaders);
      headers.set("user-agent", USER_AGENT);
      const requestId = randomUUID();
      headers.set("x-request-id", requestId);
      let usedToken;
      if (this.target.mode === "cloud" && this.tokenCache) {
        usedToken = await this.tokenCache.getToken(signal);
        headers.set("authorization", `Bearer ${usedToken}`);
      }
      let response;
      try {
        response = await this.baseFetch(url, {
          method,
          headers,
          body: bodyBytes,
          redirect: "manual",
          signal
        });
      } catch (error) {
        await failedAttempt(error, requestId, attempt);
        continue;
      }
      if (response.status === 401) {
        if (usedToken !== void 0) this.tokenCache?.invalidate(usedToken);
        if (!retriedAuth && attempt < maxAttempts) {
          retriedAuth = true;
          await response.arrayBuffer().catch(() => {
          });
          continue;
        }
      }
      if (attempt < maxAttempts && await shouldRetry(response)) {
        const waitMs = parseRetryAfterMs(response.headers.get("retry-after")) ?? this.retryPolicy.delayMs;
        if (waitMs <= this.retryPolicy.maxDelayMs) {
          await response.arrayBuffer().catch(() => {
          });
          await sleepWithSignal(waitMs, signal);
          continue;
        }
      }
      let bounded;
      try {
        bounded = await boundAnswer(response, answerLimit);
      } catch (error) {
        await failedAttempt(error, requestId, attempt);
        continue;
      }
      sentCalls.set(bounded, { method, path, requestId });
      return bounded;
    }
    throw new SandboxError("Request exhausted all retry attempts");
  }
};
var DEFAULT_FEATURES_MAX_AGE_MS = 5 * 60 * 1e3;
var FeaturesClient = class {
  /** @internal */
  constructor(transport, maxAgeMs = DEFAULT_FEATURES_MAX_AGE_MS, now = () => Date.now()) {
    this.transport = transport;
    this.maxAgeMs = maxAgeMs;
    this.now = now;
  }
  transport;
  maxAgeMs;
  now;
  cached;
  fetchedAt = 0;
  refreshing;
  /** Revalidates even a fresh cache. Mutating the returned copy does not affect later checks. */
  async get(options) {
    return structuredClone(await this.load(true, options?.signal));
  }
  /**
   * @internal Rejects missing or disabled actions and unadvertised inputs. If discovery fails,
   * the server decides whether the request is supported.
   */
  async assertSupported(action, inputs, signal) {
    const entry = await this.requireAction(action, signal);
    if (!entry) return;
    for (const input of inputs ?? []) {
      if (!entry.inputs?.includes(input))
        throw new NotSupportedError(action, input);
    }
  }
  /** @internal Undefined means that feature discovery failed, not that the action is absent. */
  async requireAction(action, signal) {
    let features;
    try {
      features = await this.load(false, signal);
    } catch {
      signal?.throwIfAborted();
      return void 0;
    }
    signal?.throwIfAborted();
    const entry = features.actions[action];
    if (!entry?.served) throw new NotSupportedError(action);
    return structuredClone(entry);
  }
  /** @internal Checks inline material against the types advertised for sandbox creation. */
  async assertSecretTypeSupported(type, signal) {
    const action = await this.requireAction("sandbox.create", signal);
    if (!action) return;
    if (!action.inputs?.includes("bindings.credentials.secret")) {
      throw new NotSupportedError(
        "sandbox.create",
        "bindings.credentials.secret"
      );
    }
    if (!action.secretTypes?.includes(type)) {
      throw new NotSupportedError(
        "sandbox.create",
        `bindings.credentials.secret.${type}`
      );
    }
  }
  async load(force, signal) {
    signal?.throwIfAborted();
    while (this.refreshing) {
      await waitForRefresh(this.refreshing, signal);
      signal?.throwIfAborted();
    }
    if (!force && this.cached && this.maxAgeMs > 0 && this.now() - this.fetchedAt < this.maxAgeMs)
      return this.cached;
    this.refreshing = this.refresh(signal);
    try {
      return await this.refreshing;
    } finally {
      this.refreshing = void 0;
    }
  }
  async refresh(signal) {
    const headers = this.cached?.etag ? { "If-None-Match": formatIfMatch(this.cached.etag) } : void 0;
    const { data, error, response } = await this.transport.request(
      (client2) => getFeatures({ client: client2, headers, signal })
    );
    if (response.status === 304 && this.cached) {
      this.fetchedAt = this.now();
      return this.cached;
    }
    if (error !== void 0 || !data) throw toSandboxApiError(response, error);
    const actions = {};
    const listed = data.actions ?? {};
    for (const [name, action] of Object.entries(listed)) {
      if (action) actions[name] = mapAction(action);
    }
    this.cached = {
      etag: extractETag(response, data.etag),
      actions
    };
    this.fetchedAt = this.now();
    return this.cached;
  }
};
function waitForRefresh(pending, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal?.reason);
    const settled = () => {
      signal?.removeEventListener("abort", abort);
      resolve();
    };
    signal?.addEventListener("abort", abort, { once: true });
    void pending.then(settled, settled);
  });
}
function mapAction(action) {
  const { limits } = action;
  return {
    served: action.served,
    authority: action.authority,
    revisions: action.revisions,
    replay: action.replay,
    pagination: action.pagination,
    filtering: action.filtering,
    ordering: action.ordering,
    streaming: action.streaming,
    resume: action.resume,
    inputs: action.inputs,
    secretTypes: action.secret_types,
    oauthServiceTypes: action.oauth_service_types,
    limits: limits && {
      maxPageSize: limits.max_page_size,
      maxOutputBytes: limits.max_output_bytes,
      maxFrameBytes: limits.max_frame_bytes,
      maxStorageEntries: limits.max_storage_entries,
      maxStoragePathBytes: limits.max_storage_path_bytes,
      maxBytes: limits.max_bytes,
      maxPathBytes: limits.max_path_bytes
    }
  };
}
function normalizeKitList(kits) {
  if (!kits?.length) return void 0;
  return kits.map(
    (kit) => typeof kit === "string" ? { ref: kit } : { ref: kit.ref, args: kit.args && { ...kit.args } }
  );
}
function mapCapability(raw) {
  const { instance, binding } = raw;
  return {
    type: raw.type,
    instance: instance && {
      service: instance.service,
      phase: instance.phase,
      path: instance.path,
      port: instance.port
    },
    optional: raw.optional,
    declaredBy: raw.declared_by,
    support: raw.support,
    binding: binding && {
      kind: binding.kind,
      serviceType: binding.service_type,
      acceptedSecretTypes: binding.accepted_secret_types
    }
  };
}
function mapCommands(raw) {
  const interactive = raw.interactive_sessions;
  return {
    entrypoint: raw.entrypoint,
    interactive: raw.interactive,
    user: raw.user,
    workingDir: raw.working_dir,
    sessions: raw.sessions && {
      prompt: raw.sessions.prompt,
      resume: raw.sessions.resume,
      continue: raw.sessions.continue,
      list: raw.sessions.list
    },
    interactiveSessions: interactive && {
      prompt: interactive.prompt,
      resume: interactive.resume,
      continue: interactive.continue,
      list: interactive.list,
      newSession: interactive.new_session,
      sessionPicker: interactive.session_picker
    }
  };
}
var KitsClient = class {
  /** @internal */
  constructor(transport, features = new FeaturesClient(transport)) {
    this.transport = transport;
    this.features = features;
  }
  transport;
  features;
  /** Previews the capabilities and commands of the spec's kits without creating a sandbox. A spec without kits previews the deployment's default workload. */
  async resolve(spec, options) {
    const kits = normalizeKitList(spec.kits);
    await this.features.requireAction("kit.resolve", options?.signal);
    const { data } = await this.transport.json(
      (client2) => resolveKits({ client: client2, body: { kits }, signal: options?.signal })
    );
    if (!data.commands)
      throw new SandboxError("Kit composition did not include commands");
    return {
      kits: data.kits.map(({ ref, digest, kind, name, version }) => ({
        ref,
        digest,
        kind,
        name,
        version
      })),
      capabilities: data.capabilities.map(mapCapability),
      commands: mapCommands(data.commands),
      warnings: data.warnings.map(({ code, kit_ref, message }) => ({
        code,
        kitRef: kit_ref,
        message
      }))
    };
  }
};
var HandleState = class {
  constructor(value) {
    this.value = value;
  }
  value;
  sequence = 0;
  applied = 0;
  get current() {
    return this.value;
  }
  info() {
    return structuredClone(this.value);
  }
  async refresh(read) {
    const ticket = ++this.sequence;
    const result = await read();
    if (ticket > this.applied) this.store(result, ticket);
  }
  // A mutation supersedes any refresh that started before its answer arrived.
  update(result) {
    this.store(result, ++this.sequence);
  }
  store(result, ticket) {
    if (result.id !== this.value.id)
      throw new SandboxError("Response belongs to a different resource");
    this.value = result;
    this.applied = ticket;
  }
};
function handleRevision(etag, enabled) {
  if (!enabled) return void 0;
  if (!etag)
    throw new SandboxError(
      "This handle has no ETag; call refresh() before modifying it"
    );
  return etag;
}
var StoredResource = class {
  #state;
  #client;
  #checks;
  /** @internal */
  constructor(client2, info, checks) {
    this.#state = new HandleState(info);
    this.#client = client2;
    this.#checks = checks;
  }
  /** @internal */
  get current() {
    return this.#state.current;
  }
  get id() {
    return this.current.id;
  }
  info() {
    return this.#state.info();
  }
  toJSON() {
    return this.info();
  }
  /** Reloads this handle's metadata and revision. */
  async refresh(options) {
    await this.#state.refresh(
      async () => (await this.#client.get(this.id, options)).info()
    );
  }
  /** @internal */
  async mutate(write) {
    const revision = handleRevision(this.current.etag, this.#checks);
    await this.write((client2) => write(client2, revision));
  }
  /** @internal Stores the answer of a write that carries its own revision check. */
  async write(write) {
    const updated = await write(this.#client);
    this.#state.update(updated.info());
  }
  /** Deletes this revision when concurrency checks are enabled. */
  async delete(options) {
    const ifMatch = handleRevision(this.current.etag, this.#checks);
    await this.#client.deleteInternal(this.id, ifMatch, options);
  }
};
async function* pages(fetchPage) {
  let pageCursor;
  do {
    const page = await fetchPage(pageCursor);
    yield* page.items;
    pageCursor = page.nextPageCursor;
  } while (pageCursor);
}
function buildFilter(fields) {
  const terms = Object.entries(fields).flatMap(([field, value]) => {
    if (!value) return [];
    if (value.includes(",")) {
      throw new SandboxError(
        `Invalid filter "${field}": value must not contain commas`
      );
    }
    return [`${field}=${value}`];
  });
  return terms.length ? terms.join(",") : void 0;
}
var REDACTED = "[REDACTED]";
var Redacted = class {
  toString() {
    return REDACTED;
  }
  toJSON() {
    return REDACTED;
  }
  [/* @__PURE__ */ Symbol.for("nodejs.util.inspect.custom")]() {
    return REDACTED;
  }
  [/* @__PURE__ */ Symbol.for("Deno.customInspect")]() {
    return REDACTED;
  }
};
var makeMaterial;
var readMaterialData;
var SecretMaterial = class _SecretMaterial extends Redacted {
  #data;
  constructor(data) {
    super();
    this.#data = data;
    Object.freeze(this);
  }
  static {
    makeMaterial = (data) => new _SecretMaterial(data);
    readMaterialData = (material) => typeof material === "object" && material !== null && #data in material ? material.#data : void 0;
  }
};
var makeInline;
var readInlineToken;
var InlineSecret = class _InlineSecret extends Redacted {
  #token;
  constructor(token) {
    super();
    this.#token = token;
    Object.freeze(this);
  }
  static {
    makeInline = (token) => new _InlineSecret(token);
    readInlineToken = (secret) => typeof secret === "object" && secret !== null && #token in secret ? secret.#token : void 0;
  }
};
function materialData(material) {
  const data = readMaterialData(material);
  if (!data)
    throw new SandboxError(
      "Secret material must be built with tokenMaterial, oauthMaterial or customMaterial"
    );
  return data;
}
function inlineTokenValue(secret) {
  const token = readInlineToken(secret);
  if (token === void 0)
    throw new SandboxError("Inline secrets must be built with inlineToken");
  return token;
}
function inlineSecretBody(secret) {
  return { token: { value: inlineTokenValue(secret) } };
}
function materialBody(material) {
  const data = materialData(material);
  switch (data.type) {
    case "token":
      return {
        service_type: data.serviceType,
        token: { value: data.value }
      };
    case "oauth_refresh": {
      const { options } = data;
      return {
        service_type: data.serviceType,
        oauth: {
          refresh_token: data.refreshToken,
          initial_access_token: options.initialAccessToken?.token,
          expires_at: options.initialAccessToken?.expiresAt?.toISOString(),
          scopes: options.scopes?.slice(),
          provider_account_id: options.providerAccountId,
          id_token: options.idToken,
          client_id: options.clientId
        }
      };
    }
    case "custom": {
      const { hosts, header, format, envVar, placeholderTemplate } = data.injection;
      return {
        custom: {
          value: data.value,
          injection: {
            hosts: [...hosts],
            header,
            format,
            env_var: envVar,
            placeholder_template: placeholderTemplate
          }
        }
      };
    }
  }
}
function defaultSecretName(serviceType) {
  return `docker-sbx:${serviceType}`;
}
function isDefaultSecret(raw, local) {
  if (raw.type === "custom" || !raw.service_type || raw.sandbox_id)
    return false;
  return local || raw.display_name === defaultSecretName(raw.service_type);
}
function matchHeader(etag) {
  return etag === void 0 ? {} : { "If-Match": formatIfMatch(etag) };
}
var SecretsClient = class {
  /** @internal */
  constructor(transport, features, concurrencyChecks = false, local = false) {
    this.transport = transport;
    this.features = features;
    this.concurrencyChecks = concurrencyChecks;
    this.local = local;
  }
  transport;
  features;
  concurrencyChecks;
  local;
  async get(id, options) {
    await this.features.requireAction("secret.get", options?.signal);
    const { data, response } = await this.transport.json(
      (client2) => getSecret({ client: client2, path: { secret_id: id }, signal: options?.signal })
    );
    return this.map(data, response);
  }
  /** Pass `nextPageCursor` as `pageCursor` with the same filters and ordering. */
  async listPage(options, pageCursor) {
    await this.features.requireAction("secret.list", options?.signal);
    const { data } = await this.transport.json(
      (client2) => listSecrets({
        client: client2,
        query: {
          limit: options?.limit,
          page_cursor: pageCursor || void 0,
          order_by: options?.orderBy,
          filter: buildFilter({
            display_name: options?.displayName,
            sandbox_id: options?.sandboxId
          })
        },
        signal: options?.signal
      })
    );
    return {
      items: data.secrets.map((item) => this.map(item)),
      nextPageCursor: data.next_page_cursor,
      totalCount: data.total_count
    };
  }
  /** Fetches pages on demand. */
  list(options) {
    const snapshot = { ...options };
    return pages((pageCursor) => this.listPage(snapshot, pageCursor));
  }
  /** The default secret of `serviceType`; throws a {@link SandboxError} matching `isNotFound` when it has none. */
  async default(serviceType, options) {
    if (!serviceType)
      throw new SandboxError("secrets.default needs a service type");
    const filter = this.local ? {} : { displayName: defaultSecretName(serviceType) };
    for await (const secret of this.list({
      ...filter,
      signal: options?.signal
    }))
      if (secret.info().default && secret.info().serviceType === serviceType)
        return secret;
    throw new SandboxError(`No default secret for service ${serviceType}`, {
      code: "not_found"
    });
  }
  /** Creates or unconditionally replaces the default secret of the material's service; the last writer wins. */
  async setDefault(material, options) {
    const data = materialData(material);
    if (data.type === "custom")
      throw new SandboxError(
        "A custom secret has no service, so it has no default secret; create it under a name with secrets.create"
      );
    try {
      return await this.create(
        defaultSecretName(data.serviceType),
        material,
        options
      );
    } catch (createError) {
      if (!(createError instanceof SandboxApiError) || createError.reason !== "NAME_IN_USE" && createError.reason !== "SERVICE_TYPE_IN_USE")
        throw createError;
      let existing;
      try {
        existing = await this.default(data.serviceType, options);
      } catch (error) {
        if (error instanceof SandboxError && error.isNotFound)
          throw createError;
        throw error;
      }
      return this.replaceInternal(existing.id, material, void 0, options);
    }
  }
  /** @internal The account's default secret of each service type; the last listed wins. */
  async defaultsByServiceType(signal) {
    const defaults2 = /* @__PURE__ */ new Map();
    for await (const secret of this.list({ signal }))
      if (secret.info().default)
        defaults2.set(secret.info().serviceType, secret.info());
    return defaults2;
  }
  /** Supported material types depend on the deployment. */
  async create(displayName, material, options) {
    const body = { ...materialBody(material), display_name: displayName };
    const signal = options?.signal;
    const key = await this.writeKey("secret.create", body, options);
    return this.write(
      body,
      () => this.transport.request(
        (client2) => createSecret({
          client: client2,
          headers: { "Idempotency-Key": key },
          body,
          signal
        })
      ),
      key
    );
  }
  /** @internal */
  async replaceInternal(id, material, ifMatch, options) {
    const body = materialBody(material);
    const signal = options?.signal;
    const key = await this.writeKey("secret.replace", body, options);
    return this.write(
      body,
      () => this.transport.request(
        (client2) => replaceSecret({
          client: client2,
          path: { secret_id: id },
          headers: {
            ...matchHeader(ifMatch),
            "Idempotency-Key": key
          },
          body,
          signal
        })
      ),
      key
    );
  }
  /** Permanently removes stored material without a revision check. An absent secret counts as success. */
  async delete(id, options) {
    if (!id) throw new SandboxError("Deleting a secret needs a secret ID");
    await this.deleteInternal(id, void 0, options);
  }
  /** @internal */
  async deleteInternal(id, ifMatch, options) {
    await this.features.requireAction("secret.delete", options?.signal);
    const { error, response } = await this.transport.request(
      (client2) => deleteSecret({
        client: client2,
        path: { secret_id: id },
        headers: matchHeader(ifMatch),
        signal: options?.signal
      })
    );
    if (!response.ok) {
      const failure = toSandboxApiError(response, error);
      if (!failure.isNotFound) throw failure;
    }
  }
  /** Reads the approval set and its revision for a later conditional replacement. */
  async approvedDomains(secretId, options) {
    await this.features.requireAction(
      "secretapproveddomain.get",
      options?.signal
    );
    const { data, response } = await this.transport.json(
      (client2) => getSecretApprovedDomains({
        client: client2,
        path: { secret_id: secretId },
        signal: options?.signal
      })
    );
    return { domains: data.domains, etag: extractETag(response, data.etag) };
  }
  /**
   * Replaces the entire approval set; the last writer wins. Omitted domains lose their approval;
   * `[]` clears the set. Use `approveDomains()` to add.
   */
  async replaceApprovedDomains(secretId, domains, options) {
    return this.writeApprovedDomains(secretId, domains, void 0, options);
  }
  async writeApprovedDomains(id, domains, ifMatch, options) {
    const body = { domains: [...domains] };
    await this.features.requireAction(
      "secretapproveddomain.replace",
      options?.signal
    );
    const { data, response } = await this.transport.json(
      (client2) => replaceSecretApprovedDomains({
        client: client2,
        path: { secret_id: id },
        headers: matchHeader(ifMatch),
        body,
        signal: options?.signal
      })
    );
    return { domains: data.domains, etag: extractETag(response, data.etag) };
  }
  /** Adds to the existing set with an ETag check, retrying on stale revisions up to three attempts. */
  async approveDomains(secretId, domains, options) {
    const requested = [...domains];
    for (let attempt = 1; ; attempt++) {
      const current2 = await this.approvedDomains(secretId, options);
      if (requested.every((domain) => current2.domains.includes(domain)))
        return current2;
      if (!current2.etag)
        throw new SandboxError("Cannot add domain approvals without an ETag");
      const merged = [.../* @__PURE__ */ new Set([...current2.domains, ...requested])].sort();
      try {
        return await this.writeApprovedDomains(
          secretId,
          merged,
          current2.etag,
          options
        );
      } catch (error) {
        if (!(error instanceof SandboxApiError) || error.statusCode !== 412 || attempt === 3)
          throw error;
      }
    }
  }
  map(raw, response) {
    return new Secret(
      this,
      {
        id: raw.id,
        displayName: raw.display_name,
        type: raw.type,
        serviceType: raw.service_type,
        sandboxId: raw.sandbox_id,
        default: isDefaultSecret(raw, this.local),
        createdAt: new Date(raw.created_at),
        updatedAt: new Date(raw.updated_at),
        etag: (response && extractETag(response, raw.etag)) ?? raw.etag,
        oauth: raw.oauth && {
          tokenEndpoint: raw.oauth.token_endpoint,
          clientId: raw.oauth.client_id,
          providerAccountId: raw.oauth.provider_account_id,
          expiresAt: raw.oauth.expires_at ? new Date(raw.oauth.expires_at) : void 0
        },
        scopes: raw.scopes,
        injection: raw.injection && {
          hosts: raw.injection.hosts,
          header: raw.injection.header,
          format: raw.injection.format,
          envVar: raw.injection.env_var,
          placeholderTemplate: raw.injection.placeholder_template
        },
        placeholder: raw.placeholder
      },
      this.concurrencyChecks
    );
  }
  async writeKey(action, body, options) {
    const entry = await this.features.requireAction(action, options?.signal);
    const type = body.token ? "token" : body.oauth ? "oauth_refresh" : "custom";
    if (entry?.secretTypes && !entry.secretTypes.includes(type))
      throw new NotSupportedError(action, type);
    if (body.oauth && entry?.oauthServiceTypes && !entry.oauthServiceTypes.includes(body.service_type ?? "")) {
      throw new NotSupportedError(action, "OAuth service type");
    }
    return resolveReplayKey(action, entry, options?.idempotencyKey);
  }
  async write(body, send2, key) {
    const { data, error, response } = await send2();
    if (data && error === void 0) return this.map(data, response);
    throw toSandboxApiError(response, error, key, [
      body.token?.value,
      body.custom?.value,
      body.oauth?.refresh_token,
      body.oauth?.initial_access_token,
      body.oauth?.id_token
    ]);
  }
};
var Secret = class extends StoredResource {
  /** A successful write advances this handle's ETag. A stale write leaves it unchanged. */
  async replace(material, options) {
    return this.mutate(
      (client2, ifMatch) => client2.replaceInternal(this.id, material, ifMatch, options)
    );
  }
};
var PAGE_SIZE = 100;
var FOLLOW_WINDOW_MS = 5 * 60 * 1e3;
var DEFAULT_FOLLOW_INTERVAL_MS = 10 * 1e3;
function policyLogFilter(options) {
  const terms = [];
  const domainTerm = buildFilter({ domain: options?.domain });
  if (domainTerm) terms.push(domainTerm);
  if (options?.lastSeenAtFrom)
    terms.push(`last_seen_at>=${options.lastSeenAtFrom.toISOString()}`);
  if (options?.lastSeenAtBefore)
    terms.push(`last_seen_at<${options.lastSeenAtBefore.toISOString()}`);
  return terms.join(",");
}
function policyLogQuery(options, pageCursor) {
  return {
    limit: PAGE_SIZE,
    page_cursor: pageCursor || void 0,
    filter: policyLogFilter(options) || void 0
  };
}
function mapPolicyLogPage(data) {
  return {
    items: data.policy_logs.map(mapPolicyLogEntry),
    nextPageCursor: data.next_page_cursor
  };
}
async function readPolicyLogs(fetchPage) {
  const entries = [];
  let pageCursor;
  do {
    const page = await fetchPage(pageCursor);
    entries.push(...page.items);
    pageCursor = page.nextPageCursor;
  } while (pageCursor);
  return entries;
}
function entryKey(entry) {
  return JSON.stringify([
    entry.sandboxId,
    entry.domain,
    entry.resource,
    entry.decision,
    entry.proxyType,
    entry.rule,
    entry.reason,
    entry.firstSeenAt?.getTime()
  ]);
}
function lastSeenTime(entry) {
  return entry.lastSeenAt?.getTime() ?? 0;
}
function latestPerEntry(read) {
  const latest = /* @__PURE__ */ new Map();
  for (const entry of read) {
    const key = entryKey(entry);
    const known = latest.get(key);
    if (!known || lastSeenTime(entry) > lastSeenTime(known) || lastSeenTime(entry) === lastSeenTime(known) && entry.count > known.count)
      latest.set(key, entry);
  }
  return [...latest.values()];
}
function changedEntries(read, emitted) {
  return latestPerEntry(read).filter((entry) => {
    const state = emitted.get(entryKey(entry));
    return !state || state.count !== entry.count || state.lastSeenAt !== lastSeenTime(entry);
  }).sort((a, b) => lastSeenTime(a) - lastSeenTime(b));
}
function followPolicyLogs(read, options = {}) {
  const { signal, intervalMs = DEFAULT_FOLLOW_INTERVAL_MS } = options;
  const since = (options.since ?? /* @__PURE__ */ new Date()).getTime();
  return feed(read, signal, intervalMs, since);
}
async function* feed(read, signal, intervalMs, since) {
  if (!(intervalMs > 0))
    throw new SandboxError("intervalMs must be a positive number");
  if (Number.isNaN(since)) throw new SandboxError("since must be a valid date");
  const emitted = /* @__PURE__ */ new Map();
  for (; ; ) {
    const bound = Math.max(since, Date.now() - FOLLOW_WINDOW_MS);
    const entries = await read({ lastSeenAtFrom: new Date(bound), signal });
    for (const entry of changedEntries(entries, emitted)) {
      emitted.set(entryKey(entry), {
        count: entry.count,
        lastSeenAt: lastSeenTime(entry)
      });
      yield entry;
      signal?.throwIfAborted();
    }
    for (const [key, state] of emitted) {
      if (state.lastSeenAt < bound) emitted.delete(key);
    }
    await sleepWithSignal(intervalMs, signal);
  }
}
function mapPolicyLogEntry(raw) {
  return {
    resource: raw.resource,
    decision: raw.decision,
    proxyType: raw.proxy_type,
    rule: raw.rule,
    reason: raw.reason,
    domain: raw.domain,
    sandboxId: raw.sandbox_id,
    firstSeenAt: raw.first_seen_at ? new Date(raw.first_seen_at) : void 0,
    lastSeenAt: raw.last_seen_at ? new Date(raw.last_seen_at) : void 0,
    count: raw.count ?? 0
  };
}
async function fetchAccountPolicyLogPage(transport, features, options, pageCursor) {
  const query = policyLogQuery(options, pageCursor);
  await features.requireAction(
    "networkpolicy.list_policy_logs",
    options?.signal
  );
  const { data } = await transport.json(
    (client2) => listPolicyLogs({
      client: client2,
      query,
      signal: options?.signal
    })
  );
  return mapPolicyLogPage(data);
}
function mapHttpTarget(raw) {
  return {
    host: raw.host,
    port: raw.port,
    path: raw.path,
    queryParameters: raw.query_parameters?.map((parameter) => ({
      name: parameter.name,
      valuePattern: parameter.value_pattern
    }))
  };
}
function mapRule(raw) {
  return {
    id: raw.id,
    displayName: raw.display_name,
    decision: raw.decision,
    actions: raw.actions,
    targets: raw.targets,
    httpTargets: raw.http_targets?.map(mapHttpTarget),
    excludedTargets: raw.excluded_targets
  };
}
function mapPolicy(raw, response) {
  return {
    id: raw.id,
    etag: (response && extractETag(response, raw.etag)) ?? raw.etag,
    displayName: raw.display_name,
    description: raw.description,
    appliesTo: raw.applies_to,
    enabled: raw.enabled,
    managedBy: raw.managed_by,
    builtIn: raw.built_in,
    approval: raw.approval,
    rules: raw.rules.map(mapRule),
    createdAt: new Date(raw.created_at),
    updatedAt: new Date(raw.updated_at)
  };
}
function toWireRule(rule) {
  return {
    id: rule.id,
    display_name: rule.displayName,
    decision: rule.decision,
    actions: [...rule.actions],
    targets: rule.targets && [...rule.targets],
    http_targets: rule.httpTargets?.map((target) => ({
      host: target.host,
      port: target.port,
      path: target.path,
      query_parameters: target.queryParameters?.map((parameter) => ({
        name: parameter.name,
        value_pattern: parameter.valuePattern
      }))
    }))
  };
}
function toWirePatch(patch) {
  const body = {};
  if (patch.displayName) body.display_name = patch.displayName;
  if (patch.description !== void 0) body.description = patch.description;
  if (patch.appliesTo !== void 0) body.applies_to = patch.appliesTo;
  if (patch.rules !== void 0) body.rules = patch.rules.map(toWireRule);
  if (patch.approval !== void 0)
    body.approval = patch.approval;
  if (Object.keys(body).length === 0)
    throw new SandboxError(
      "Updating a policy needs a patch that changes a field"
    );
  return body;
}
var PoliciesClient = class {
  /** @internal */
  constructor(transport, features, concurrencyChecks = false) {
    this.transport = transport;
    this.features = features;
    this.concurrencyChecks = concurrencyChecks;
  }
  transport;
  features;
  concurrencyChecks;
  async create(displayName, options) {
    if (!displayName)
      throw new SandboxError("Creating a policy needs a display name");
    await this.features.requireAction("policy.create", options?.signal);
    const { data, response } = await this.transport.json(
      (client2) => createPolicy({
        client: client2,
        body: {
          display_name: displayName,
          description: options?.description,
          applies_to: options?.appliesTo,
          approval: options?.approval,
          rules: options?.rules?.map(toWireRule)
        },
        signal: options?.signal
      })
    );
    return new Policy(this, mapPolicy(data, response), this.concurrencyChecks);
  }
  async get(id, options) {
    await this.features.requireAction("policy.get", options?.signal);
    const { data, response } = await this.transport.json(
      (client2) => getPolicy({ client: client2, path: { policy_id: id }, signal: options?.signal })
    );
    return new Policy(this, mapPolicy(data, response), this.concurrencyChecks);
  }
  /** The API answers with every matching policy at once. */
  list(options) {
    return this.listAll({ ...options });
  }
  async *listAll(options) {
    await this.features.requireAction("policy.list", options.signal);
    const { data } = await this.transport.json(
      (client2) => listPolicies({
        client: client2,
        query: {
          order_by: options.orderBy,
          filter: buildFilter({
            display_name: options.displayName,
            managed_by: options.managedBy
          })
        },
        signal: options.signal
      })
    );
    for (const item of data.policies)
      yield new Policy(this, mapPolicy(item), this.concurrencyChecks);
  }
  /**
   * Reads every page of the policy log of every sandbox of the account and returns the entries that match the filters, most recently seen first.
   * Without `lastSeenAtFrom` this is the whole retained log, which can be large.
   * An entry shows up about a minute after the traffic it records.
   */
  async logs(options) {
    return readPolicyLogs(
      (pageCursor) => fetchAccountPolicyLogPage(
        this.transport,
        this.features,
        options,
        pageCursor
      )
    );
  }
  /**
   * The new and the changed entries of the policy log of every sandbox of the account, as a feed to read with `for await`; nothing runs before the iteration starts.
   * It reads the log at once, then every `intervalMs`, and reports an entry again when its count or last-seen time changed; within one read the oldest last-seen time comes first.
   * An entry shows up about a minute after the traffic it records, so a read looks back 5 minutes at most.
   * The feed ends when the loop is left or when a read fails, which throws out of the loop; aborting the signal throws the signal's reason.
   */
  followLogs(options) {
    return followPolicyLogs((filters) => this.logs(filters), options);
  }
  /** @internal */
  async updateInternal(id, body, ifMatch, options) {
    await this.features.requireAction("policy.update", options?.signal);
    const { data, response } = await this.transport.json(
      (client2) => updatePolicy({
        client: client2,
        path: { policy_id: id },
        headers: { "If-Match": ifMatch ? formatIfMatch(ifMatch) : void 0 },
        body,
        signal: options?.signal
      })
    );
    return new Policy(this, mapPolicy(data, response), this.concurrencyChecks);
  }
  /**
   * Reads the policy, replaces its rules by those `change` returns and sends them with the ETag it read,
   * whatever `concurrencyChecks` says: a concurrent change fails with HTTP 412 and is not retried.
   * @internal
   */
  async replaceRulesInternal(id, change, options) {
    await this.features.requireAction("policy.update", options?.signal);
    const current2 = (await this.get(id, options)).info();
    if (!current2.etag)
      throw new SandboxError(`The API sent no ETag for policy ${id}`);
    const rules = change(current2).map(toWireRule);
    return this.updateInternal(id, { rules }, current2.etag, options);
  }
  /** Deletes by ID without a revision check. An absent policy counts as success. */
  async delete(id, options) {
    if (!id) throw new SandboxError("Deleting a policy needs a policy ID");
    await this.deleteInternal(id, void 0, options);
  }
  /** @internal */
  async deleteInternal(id, ifMatch, options) {
    await this.features.requireAction("policy.delete", options?.signal);
    const { error, response } = await this.transport.request(
      (client2) => deletePolicy({
        client: client2,
        path: { policy_id: id },
        headers: ifMatch ? { "If-Match": formatIfMatch(ifMatch) } : {},
        signal: options?.signal
      })
    );
    if (!response.ok) {
      const failure = toSandboxApiError(response, error);
      if (!failure.isNotFound) throw failure;
    }
  }
};
var Policy = class extends StoredResource {
  get displayName() {
    return this.current.displayName;
  }
  /** A successful write advances this handle's ETag. A stale write leaves it unchanged. */
  async update(patch, options) {
    const body = toWirePatch(patch);
    return this.mutate(
      (client2, ifMatch) => client2.updateInternal(this.id, body, ifMatch, options)
    );
  }
  /**
   * Appends rules to the policy's list. It reads the policy and writes the list back with the ETag it read,
   * so a concurrent change is refused (HTTP 412) instead of being overwritten; existing rules keep their IDs.
   * The existing rules are sent back as read: the read-only `excludedTargets` of a rule are not carried, and a policy holding
   * a rule the API reports with an `unspecified` decision or action cannot be changed through `addRules` or `removeRule`,
   * because the API refuses the write. When a write fails, the handle is left as it was.
   */
  async addRules(rules, options) {
    if (rules.length === 0)
      throw new SandboxError("Adding rules needs at least one rule");
    const added = [...rules];
    return this.write(
      (client2) => client2.replaceRulesInternal(
        this.id,
        (current2) => [...current2.rules, ...added],
        options
      )
    );
  }
  /**
   * Removes the rule with the given ID, under the same ETag check and with the same limits as `addRules`.
   * Throws a {@link SandboxError} matching `isNotFound`, without writing, when the policy has no such rule.
   */
  async removeRule(ruleId, options) {
    return this.write(
      (client2) => client2.replaceRulesInternal(
        this.id,
        (current2) => {
          const kept = current2.rules.filter((rule) => rule.id !== ruleId);
          if (kept.length === current2.rules.length)
            throw new SandboxError(`Policy ${this.id} has no rule ${ruleId}`, {
              code: "not_found"
            });
          return kept;
        },
        options
      )
    );
  }
};
function mapVolume(raw, response) {
  return {
    id: raw.id,
    displayName: raw.display_name,
    createdAt: new Date(raw.created_at),
    etag: (response && extractETag(response, raw.etag)) ?? raw.etag
  };
}
var VolumesClient = class {
  /** @internal */
  constructor(transport, features, concurrencyChecks = false) {
    this.transport = transport;
    this.features = features;
    this.concurrencyChecks = concurrencyChecks;
  }
  transport;
  features;
  concurrencyChecks;
  /** Allocates persistent storage without attaching it to a sandbox. */
  async create(displayName, options) {
    if (!displayName)
      throw new SandboxError("Creating a volume needs a display name");
    const entry = await this.features.requireAction(
      "volume.create",
      options?.signal
    );
    const key = resolveReplayKey(
      "volume.create",
      entry,
      options?.idempotencyKey
    );
    const { data, response } = await this.transport.json(
      (client2) => createVolume({
        client: client2,
        body: { display_name: displayName },
        headers: { "Idempotency-Key": key },
        signal: options?.signal
      }),
      key
    );
    return new Volume(this, mapVolume(data, response), this.concurrencyChecks);
  }
  async get(id, options) {
    await this.features.requireAction("volume.get", options?.signal);
    const { data, response } = await this.transport.json(
      (client2) => getVolume({ client: client2, path: { volume_id: id }, signal: options?.signal })
    );
    return new Volume(this, mapVolume(data, response), this.concurrencyChecks);
  }
  /** Pass `nextPageCursor` as `pageCursor` with the same filters and ordering. */
  async listPage(options, pageCursor) {
    await this.features.requireAction("volume.list", options?.signal);
    const { data } = await this.transport.json(
      (client2) => listVolumes({
        client: client2,
        query: {
          limit: options?.limit,
          page_cursor: pageCursor || void 0,
          order_by: options?.orderBy,
          filter: buildFilter({ display_name: options?.displayName })
        },
        signal: options?.signal
      })
    );
    return {
      items: data.volumes.map(
        (item) => new Volume(this, mapVolume(item), this.concurrencyChecks)
      ),
      nextPageCursor: data.next_page_cursor,
      totalCount: data.total_count
    };
  }
  /** Fetches pages on demand. */
  list(options) {
    const snapshot = { ...options };
    return pages((pageCursor) => this.listPage(snapshot, pageCursor));
  }
  /** @internal */
  async updateInternal(id, patch, ifMatch, options) {
    if (!patch.displayName)
      throw new SandboxError(
        "Updating a volume needs a patch that changes a field"
      );
    const body = { display_name: patch.displayName };
    const entry = await this.features.requireAction(
      "volume.update",
      options?.signal
    );
    const key = resolveReplayKey(
      "volume.update",
      entry,
      options?.idempotencyKey
    );
    const { data, response } = await this.transport.json(
      (client2) => updateVolume({
        client: client2,
        path: { volume_id: id },
        headers: {
          "Idempotency-Key": key,
          "If-Match": ifMatch ? formatIfMatch(ifMatch) : void 0
        },
        body,
        signal: options?.signal
      }),
      key
    );
    return new Volume(this, mapVolume(data, response), this.concurrencyChecks);
  }
  /** Deletes by ID without a revision check. An absent volume counts as success. */
  async delete(id, options) {
    if (!id) throw new SandboxError("Deleting a volume needs a volume ID");
    await this.deleteInternal(id, void 0, options);
  }
  /** @internal */
  async deleteInternal(id, ifMatch, options) {
    await this.features.requireAction("volume.delete", options?.signal);
    const { error, response } = await this.transport.request(
      (client2) => deleteVolume({
        client: client2,
        path: { volume_id: id },
        headers: ifMatch ? { "If-Match": formatIfMatch(ifMatch) } : {},
        signal: options?.signal
      })
    );
    if (!response.ok) {
      const failure = toSandboxApiError(response, error);
      if (!failure.isNotFound) throw failure;
    }
  }
};
var Volume = class extends StoredResource {
  get displayName() {
    return this.current.displayName;
  }
  /** A successful write advances this handle's ETag. A stale write leaves it unchanged. */
  async update(patch, options) {
    return this.mutate(
      (client2, ifMatch) => client2.updateInternal(this.id, patch, ifMatch, options)
    );
  }
};
function copyCredentials(credentials) {
  return credentials.map((item) => ({ ...item }));
}
function checkCredentials(credentials) {
  for (const item of credentials) {
    if (item.secret !== void 0) inlineTokenValue(item.secret);
    if (item.secretId === void 0 === (item.secret === void 0))
      throw new SandboxError(
        `The credential bound to service ${item.service} needs exactly one of secretId or secret`
      );
  }
}
async function bindDefaultSecrets(secrets, kits, features, spec, signal) {
  if (spec.automaticBinding === false || spec.credentials?.length) return spec;
  const resolved = { ...spec, automaticBinding: false };
  if (!await servesAutomaticBinding(features, signal)) return resolved;
  const declared = declaredCredentials(await kits.resolve(spec, { signal }));
  if (!declared.length) return resolved;
  const defaults2 = await secrets.defaultsByServiceType(signal);
  const credentials = declared.flatMap(
    ({ service, serviceType, acceptedTypes }) => {
      const secret = defaults2.get(serviceType);
      return secret && acceptedTypes.includes(secret.type) ? [{ service, secretId: secret.id }] : [];
    }
  );
  return credentials.length ? { ...resolved, credentials } : resolved;
}
async function servesAutomaticBinding(features, signal) {
  try {
    await features.assertSupported(
      "sandbox.create",
      ["bindings.credentials"],
      signal
    );
    await features.assertSupported("kit.resolve", void 0, signal);
    await features.assertSupported("secret.list", void 0, signal);
    return true;
  } catch (error) {
    if (error instanceof NotSupportedError) return false;
    throw error;
  }
}
function declaredCredentials(composition) {
  const declared = [];
  for (const { support, binding, instance } of composition.capabilities) {
    if (support !== "needs_binding" || binding?.kind !== "secret") continue;
    const service = instance?.service ?? "";
    const accepted = binding.acceptedSecretTypes ?? [];
    const existing = declared.find((item) => item.service === service);
    if (!existing) {
      declared.push({
        service,
        serviceType: binding.serviceType ?? "",
        acceptedTypes: [...accepted]
      });
      continue;
    }
    existing.acceptedTypes = existing.acceptedTypes.filter(
      (type) => accepted.includes(type)
    );
  }
  return declared;
}
var OPERATIONS_PREFIX = "/v0/operations/";
function extractOperationId(location, apiBaseUrl) {
  if (!location || !location.trim()) {
    throw new SandboxError(
      "202 Accepted response is missing a Location header"
    );
  }
  const base = new URL(apiBaseUrl);
  let resolved;
  try {
    resolved = new URL(location, base);
  } catch {
    throw new SandboxError(`Invalid operation Location header: "${location}"`);
  }
  if (resolved.protocol !== base.protocol || resolved.host !== base.host) {
    throw new SandboxError(
      `Refused cross-origin operation Location header: "${location}"`
    );
  }
  const expectedPrefix = OPERATIONS_PREFIX;
  if (!resolved.pathname.startsWith(expectedPrefix)) {
    throw new SandboxError(
      `Refused unexpected operation Location path: "${location}"`
    );
  }
  const remainder = resolved.pathname.slice(expectedPrefix.length);
  if (!remainder || remainder.includes("/")) {
    throw new SandboxError(
      `Invalid operation ID in Location header: "${location}"`
    );
  }
  let id;
  try {
    id = decodeURIComponent(remainder);
  } catch {
    throw new SandboxError("Invalid operation ID in Location header");
  }
  if (id.includes("/") || id.includes("\\") || id === "." || id === "..") {
    throw new SandboxError("Invalid operation ID in Location header");
  }
  return id;
}
function isTerminal(status) {
  return status === "succeeded" || status === "failed";
}
var Operation = class {
  /**
   * @internal `state` is a running state with the operation's ID when `polling` is given, else a
   * completed one. `secretValues` are the values the server may echo; they are redacted from
   * poll errors, the failure and the result's errors.
   */
  constructor(resourceId, state, result, polling, secretValues) {
    this.resourceId = resourceId;
    this.result = result;
    this.polling = polling;
    this.current = state;
    this.#secretValues = secretValues;
  }
  resourceId;
  result;
  polling;
  current;
  failure;
  cleanup;
  /** Private to the class, so neither `console.log` nor `JSON.stringify` shows the values. */
  #secretValues;
  settled;
  /** Copies the last observed status without polling the server. */
  get state() {
    return structuredClone(this.current);
  }
  /**
   * Polls to completion and returns the result, read once and returned by every later wait.
   * You can wait again after cancellation.
   * @throws {@link OperationError} if the server reports a failed operation.
   */
  async wait(options) {
    const signal = options?.signal;
    const secretValues = this.#secretValues;
    const redact = redactEchoes(secretValues ?? []);
    while (!isTerminal(this.current.status) && this.polling) {
      const { transport, pollIntervalMs } = this.polling;
      const operationId = this.current.id;
      await this.polling.features.requireAction("operation.get", signal);
      let data;
      try {
        ({ data } = await transport.json(
          (client2) => getOperation({ client: client2, path: { operation_id: operationId }, signal })
        ));
      } catch (error) {
        throw redactApiError(error, secretValues);
      }
      const failure = data.failure && {
        reason: data.failure.reason,
        message: redact(data.failure.message)
      };
      if (isTerminal(this.current.status)) break;
      this.current = {
        id: data.id,
        status: data.status,
        kind: data.kind,
        resource: data.resource,
        superseded: data.superseded,
        failure
      };
      if (data.status === "failed") {
        this.failure = new OperationError(structuredClone(this.current));
      } else if (data.status !== "succeeded") {
        await sleepWithSignal(pollIntervalMs, signal);
      }
    }
    if (this.failure) {
      this.cleanup ??= this.polling?.onFailure?.();
      await this.cleanup;
      throw this.failure;
    }
    signal?.throwIfAborted();
    if (this.settled) return this.settled.value;
    let value;
    try {
      value = await this.result(options);
    } catch (error) {
      throw redactApiError(error, secretValues);
    }
    this.settled ??= { value };
    return this.settled.value;
  }
};
var OCI_SCHEME = "oci://";
var HUB_HOSTS = /* @__PURE__ */ new Set([
  "docker.io",
  "index.docker.io",
  "registry-1.docker.io",
  "registry-1-stage.docker.io"
]);
function parseKitReference(ref) {
  let name = ref;
  if (name.slice(0, OCI_SCHEME.length).toLowerCase() === OCI_SCHEME)
    name = name.slice(OCI_SCHEME.length);
  if (!name || name.includes("://")) return void 0;
  const at = name.indexOf("@");
  const digest = at < 0 ? "" : name.slice(at + 1);
  if (at >= 0) name = name.slice(0, at);
  let host = "docker.io";
  const slash = name.indexOf("/");
  const first = name.slice(0, slash);
  if (slash >= 0 && (/[.:]/.test(first) || first === "localhost")) {
    host = first;
    name = name.slice(slash + 1);
  }
  let tag = "";
  const colon = name.lastIndexOf(":");
  if (colon > name.lastIndexOf("/")) {
    tag = name.slice(colon + 1);
    name = name.slice(0, colon);
  }
  if (!name) return void 0;
  return { host, repository: name, tag, digest };
}
function form(ref, host, repository) {
  let out = `${OCI_SCHEME}${host}/${repository}`;
  if (ref.tag) out += `:${ref.tag}`;
  if (ref.digest) out += `@${ref.digest}`;
  if (!ref.tag && !ref.digest) out += ":latest";
  return out;
}
function exact(ref) {
  return form(ref, ref.host.replace(/:443$/, ""), ref.repository);
}
function canonical(ref) {
  let host = ref.host.replace(/:443$/, "");
  let repository = ref.repository;
  if (HUB_HOSTS.has(host)) {
    host = "docker.io";
    if (!repository.includes("/")) repository = `library/${repository}`;
  }
  return form(ref, host, repository);
}
function pinnedRef(ref, digest) {
  return `${OCI_SCHEME}${ref.host}/${ref.repository}@${digest}`;
}
var Untied = class extends Error {
};
function pinnedToInstalled(kits, installed) {
  const matched = /* @__PURE__ */ new Set();
  return kits.map((kit) => {
    const ref = parseKitReference(kit.ref);
    if (!ref) throw new Untied(`kit ${kit.ref} is not an OCI reference`);
    let index;
    try {
      index = installedIndex(ref, installed, matched);
    } catch (error) {
      throw new Untied(`kit ${kit.ref}: ${error.message}`);
    }
    matched.add(index);
    const digest = installed[index].digest;
    return {
      spec: { ref: pinnedRef(ref, digest), args: kit.args && { ...kit.args } },
      digest
    };
  });
}
function pinnedAsReported(reported) {
  if (!reported.length) throw new Untied("the sandbox reports no kit");
  return reported.map((kit) => {
    const ref = parseKitReference(kit.ref);
    if (!ref) throw new Untied(`kit ${kit.ref} is not an OCI reference`);
    if (!kit.digest)
      throw new Untied(`the sandbox reports no digest for kit ${kit.ref}`);
    return {
      spec: {
        ref: pinnedRef(ref, kit.digest),
        args: kit.args && { ...kit.args }
      },
      digest: kit.digest
    };
  });
}
function installedIndex(ref, installed, matched) {
  for (const key of [exact, canonical]) {
    const found = installed.flatMap((kit, index) => {
      const reported = parseKitReference(kit.ref);
      return reported && !matched.has(index) && key(reported) === key(ref) ? [index] : [];
    });
    if (found.length > 1)
      throw new Error(`${found.length} kits the sandbox reports match it`);
    if (found.length === 1) {
      if (!installed[found[0]].digest)
        throw new Error("the sandbox reports no digest for it");
      return found[0];
    }
  }
  throw new Error("the sandbox reports no kit of that reference");
}
function resolvedAsInstalled(resolved, pinned, installed) {
  if (!pinned.length) return sameWorkload(resolved, installed);
  for (const kit of pinned) {
    if (!resolved.some((r) => r.digest === kit.digest))
      throw new Untied(
        `the resolve of kit ${kit.spec.ref} reports no kit of digest ${kit.digest}`
      );
  }
}
function sameWorkload(resolved, installed) {
  const workload = installed.find((k) => k.kind === "workload" && k.digest);
  if (!workload) throw new Untied("the sandbox reports no workload digest");
  const resolvedWorkload = resolved.find((k) => k.kind === "workload");
  if (resolvedWorkload?.digest !== workload.digest)
    throw new Untied(
      `the default workload resolves to another revision than the installed ${workload.digest}`
    );
}
async function resolveInstalledKitCommands(kits, sandbox, createdFrom, options) {
  const untied = (reason) => new SandboxError(
    `${reason.message}, so the kit commands cannot be tied to the revision installed in sandbox ${sandbox.id}: resolve the kits with kits.resolve() and pass the composition's commands to kitCommandsFrom()`,
    { cause: reason, code: "conflict" }
  );
  let installed = sandbox.kits();
  let pinned;
  try {
    if (createdFrom) {
      if (!installed.length || installed.some((kit) => !kit.digest))
        installed = await sandbox.refresh(options);
      pinned = pinnedToInstalled(createdFrom, installed);
    } else {
      pinned = pinnedAsReported(installed);
    }
  } catch (error) {
    throw error instanceof Untied ? untied(error) : error;
  }
  const preview = await kits.resolve(
    { kits: pinned.map(({ spec }) => spec) },
    { signal: options?.signal }
  );
  try {
    resolvedAsInstalled(preview.kits, pinned, installed);
  } catch (error) {
    throw error instanceof Untied ? untied(error) : error;
  }
  return preview.commands;
}
function bytesOf(piece) {
  return typeof piece === "string" ? Buffer.from(piece) : piece;
}
async function* pieces(input) {
  if (typeof input === "string" || input instanceof Uint8Array) {
    yield bytesOf(input);
    return;
  }
  for await (const piece of input) yield bytesOf(piece);
}
async function feedStdin(session, input) {
  const stdin = session.stdin();
  for await (const piece of pieces(input)) await writeTo(stdin, piece);
  await endWritable(stdin);
}
function writeTo(stream, data) {
  return new Promise(
    (resolve, reject) => stream.write(
      data,
      (error) => error ? reject(error) : resolve()
    )
  );
}
function endWritable(stream) {
  return new Promise((resolve, reject) => {
    stream.once("error", reject);
    stream.end(() => {
      stream.off("error", reject);
      resolve();
    });
  });
}
var SinkWriter = class {
  constructor(sink) {
    this.sink = sink;
    sink.on("error", this.ignore);
  }
  sink;
  // A stream that fails emits "error" too; listening keeps that from ending the program.
  ignore = () => {
  };
  write(data) {
    return new Promise((resolve, reject) => {
      this.sink.write(
        data,
        (error) => error ? reject(error) : resolve()
      );
    });
  }
  /** Stops listening for the stream's errors. */
  release() {
    this.sink.off("error", this.ignore);
  }
};
var MAX_UNREAD_BYTES = 1024 * 1024;
var SIGNALS = {
  SIGTERM: "term",
  SIGKILL: "kill",
  SIGINT: "int",
  SIGHUP: "hup",
  SIGQUIT: "quit",
  SIGUSR1: "usr1",
  SIGUSR2: "usr2"
};
function asError(value) {
  return value instanceof Error ? value : new SandboxError("Sandbox process failed", { cause: value });
}
var SandboxChildProcess = class extends EventEmitter {
  stdout = new PassThrough();
  stderr = new PassThrough();
  stdin;
  process;
  session;
  controller = new AbortController();
  queuedSignals = [];
  exit;
  done = false;
  signalDelivered = false;
  /** @internal */
  constructor(processes, argv, options = {}) {
    super();
    const { signal, cwd, env, ...remoteOptions } = options;
    let resolveSession;
    let rejectSession;
    const inputSession = new Promise((resolve, reject) => {
      resolveSession = resolve;
      rejectSession = reject;
    });
    void inputSession.catch(() => {
    });
    this.stdin = new Writable({
      write(chunk, _encoding, callback) {
        void inputSession.then((session) => writeTo(session.stdin(), chunk)).then(
          () => callback(),
          (error) => callback(asError(error))
        );
      },
      final(callback) {
        void inputSession.then((session) => endWritable(session.stdin())).then(
          () => callback(),
          (error) => callback(asError(error))
        );
      }
    });
    this.stdin.on("error", () => {
    });
    const stdioClosed = Promise.all(
      [this.stdin, this.stdout, this.stderr].map(
        (stream) => new Promise((resolve) => stream.once("close", resolve))
      )
    );
    const abort = () => {
      const error = new Error("The operation was aborted", {
        cause: signal?.reason
      });
      error.name = "AbortError";
      this.controller.abort(error);
    };
    if (signal?.aborted) abort();
    else signal?.addEventListener("abort", abort, { once: true });
    const startOptions = {
      ...remoteOptions,
      workingDir: cwd,
      env: env && { ...env }
    };
    const args = [...argv];
    const run = async () => {
      try {
        await processes.requireInteraction({ signal: this.controller.signal });
        this.controller.signal.throwIfAborted();
        this.process = await processes.start(args, startOptions);
        this.controller.signal.throwIfAborted();
        this.session = await this.process.attach({
          signal: this.controller.signal
        });
        resolveSession(this.session);
        queueMicrotask(() => this.emit("spawn"));
        for (const requested of this.queuedSignals.splice(0))
          this.sendSignal(requested);
        this.exit = await this.pump(this.session);
        this.done = true;
        queueMicrotask(() => this.emit("exit", this.exit.exitCode, null));
      } catch (error) {
        this.done = true;
        const failure = asError(
          this.controller.signal.aborted ? this.controller.signal.reason : error
        );
        rejectSession(failure);
        if (this.process && !this.exit) {
          void this.process.signal("term", { signal: AbortSignal.timeout(5e3) }).catch(() => {
          });
        }
        queueMicrotask(() => this.emit("error", failure));
      } finally {
        signal?.removeEventListener("abort", abort);
        this.session?.close();
        this.stdin.destroy();
        this.stdout.end();
        this.stderr.end();
        setImmediate(() => {
          for (const stream of [this.stdout, this.stderr]) {
            if (!Readable2.isDisturbed(stream) && stream.listenerCount("readable") === 0)
              stream.resume();
          }
        });
        void stdioClosed.then(
          () => queueMicrotask(() => this.emit("close", this.exitCode, null))
        );
      }
    };
    queueMicrotask(() => {
      void run();
    });
  }
  /** The PID inside the sandbox, when reported by the daemon. */
  get pid() {
    return this.process?.pid;
  }
  get id() {
    return this.process?.id;
  }
  get exitCode() {
    return this.exit?.exitCode ?? null;
  }
  get exitReason() {
    return this.exit?.reason;
  }
  /** The sandbox API does not identify the signal that caused an exit. */
  get signalCode() {
    return null;
  }
  /** Whether the daemon has confirmed delivery of a kill request. */
  get killed() {
    return this.signalDelivered;
  }
  /**
   * Queues a signal (default `SIGTERM`). `true` means queued, not delivered.
   * Delivery failures emit `error` while the child is active.
   */
  kill(signal = "SIGTERM") {
    if (!Object.hasOwn(SIGNALS, signal))
      throw new SandboxError(`Unsupported signal: ${signal}`);
    if (this.done || this.controller.signal.aborted) return false;
    const requested = SIGNALS[signal];
    if (this.session) this.sendSignal(requested);
    else this.queuedSignals.push(requested);
    return true;
  }
  sendSignal(signal) {
    void this.process.signal(signal).then(
      () => {
        this.signalDelivered = true;
      },
      (error) => {
        if (!this.done) this.emit("error", asError(error));
      }
    );
  }
  async pump(session) {
    let received = false;
    for await (const event of session) {
      this.controller.signal.throwIfAborted();
      if (event.type === "exited") return event;
      if (event.type === "retention" && event.truncated && !received) {
        throw new SandboxError("Unread process output was discarded");
      }
      if (event.type === "output" && event.stream !== "stdout" && event.stream !== "stderr" && event.stream !== "pty")
        continue;
      if (event.type === "output") {
        received = true;
        const stream = event.stream === "stderr" ? this.stderr : this.stdout;
        if (!stream.destroyed && !stream.write(event.data)) {
          if (Readable2.isDisturbed(stream) || stream.readableFlowing !== null || stream.listenerCount("readable") > 0) {
            await session.pauseOutputWhile(
              () => waitForDrain(stream, this.controller.signal)
            );
          } else if (stream.writableLength + stream.readableLength > MAX_UNREAD_BYTES) {
            throw new SandboxError(
              "Process output exceeded 1 MiB without a reader; consume stdout and stderr while the process runs"
            );
          }
        }
      }
    }
    throw new SandboxError("Process session closed before the process exited");
  }
};
function waitForDrain(stream, signal) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      signal.removeEventListener("abort", abort);
      stream.off("drain", ready);
      stream.off("close", ready);
      stream.off("error", fail);
    };
    const ready = () => {
      cleanup();
      resolve();
    };
    const fail = (error) => {
      cleanup();
      reject(error);
    };
    const abort = () => fail(signal.reason);
    stream.once("drain", ready);
    stream.once("close", ready);
    stream.once("error", fail);
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) abort();
    else if (stream.destroyed || !stream.writableNeedDrain) ready();
  });
}
var KNOWN_STREAMS = /* @__PURE__ */ new Set(["stdout", "stderr", "pty"]);
async function runProcess(processes, argv, options, onOutput) {
  const { signal, stdin, ...input } = options;
  const start = structuredClone(input);
  await processes.requireInteraction({ signal });
  signal?.throwIfAborted();
  const process2 = await processes.start([...argv], { ...start, signal });
  let stdinFailure;
  try {
    var _stack = [];
    try {
      const session = __using(_stack, await processes.follow(process2.id, { signal }), true);
      if (stdin !== void 0)
        feedStdin(session, stdin).catch((error) => {
          if (error instanceof AttachmentClosedError) return;
          stdinFailure ??= error;
          session.close();
        });
      for await (const event of session) {
        signal?.throwIfAborted();
        if (event.type === "exited")
          return { exitCode: event.exitCode, reason: event.reason };
        if (event.type !== "output" || !KNOWN_STREAMS.has(event.stream)) continue;
        const written = onOutput?.(event.stream, event.data);
        if (written) await session.pauseOutputWhile(() => written);
      }
      throw new SandboxError("Process session closed before process exited");
    } catch (_) {
      var _error = _, _hasError = true;
    } finally {
      var _promise = __callDispose(_stack, _error, _hasError);
      _promise && await _promise;
    }
  } catch (error) {
    const failure = signal?.aborted ? signal.reason : stdinFailure ?? error;
    await process2.signal("kill", { signal: AbortSignal.timeout(3e4) }).catch(() => {
    });
    throw failure;
  }
}
var SandboxCommand = class {
  /** @internal */
  constructor(processes, argv, defaults2 = {}, needsTerminal = false, refusal) {
    this.processes = processes;
    this.defaults = defaults2;
    this.needsTerminal = needsTerminal;
    this.refusal = refusal;
    this.args = [...argv];
  }
  processes;
  defaults;
  needsTerminal;
  refusal;
  /** The command name and its arguments; change them before a call to run another command. */
  args;
  /** Buffers output and returns nonzero exit codes. */
  async exec(options) {
    return this.processes.exec(this.args, this.options("exec", options));
  }
  /** Returns before exit. With `console`, binds it to the process until the exit. */
  async start(options) {
    const { console: terminal, ...rest } = options ?? {};
    const start = this.options("start", {
      ...rest,
      pty: rest.pty ?? terminal?.size()
    });
    if (terminal)
      await this.processes.requireInteraction({ signal: rest.signal });
    const process2 = await this.processes.start(this.args, start);
    if (terminal) process2.bindConsole(terminal, rest.signal);
    return process2;
  }
  /**
   * Runs to exit, feeding `stdin` and writing output to `stdout` and `stderr` as it arrives;
   * output without a stream is discarded. With `console`, the console is the process's terminal
   * instead. Throws {@link ProcessExitError} on a nonzero exit code.
   */
  async run(options) {
    if (options?.console) return this.runOnConsole(options);
    const { stdout, stderr, ...rest } = options ?? {};
    const sinks = {
      stdout: stdout && new SinkWriter(stdout),
      stderr: stderr && new SinkWriter(stderr)
    };
    try {
      const exit = await runProcess(
        this.processes,
        this.args,
        this.options("run", rest),
        (stream, bytes) => (stream === "stderr" ? sinks.stderr : sinks.stdout)?.write(bytes)
      );
      if (exit.exitCode !== 0) throw new ProcessExitError(exit);
    } finally {
      sinks.stdout?.release();
      sinks.stderr?.release();
    }
  }
  /** Starts with the console bound and waits for the exit; an early failure kills the process. */
  async runOnConsole(options) {
    for (const stream of ["stdin", "stdout", "stderr"])
      if (options[stream] !== void 0)
        throw new SandboxError(`run: ${stream} is set beside console`, {
          code: "invalid_argument"
        });
    const process2 = await this.start(options);
    let exit;
    try {
      exit = await process2.wait({ signal: options.signal });
    } finally {
      if (!exit) {
        await process2.signal("kill", { signal: AbortSignal.timeout(3e4) }).catch(() => {
        });
        await process2.consoleRestored();
      }
    }
    if (exit.exitCode !== 0) throw new ProcessExitError(exit);
  }
  /**
   * Returns standard output; a pseudo-terminal's output counts as standard output. Standard
   * error goes to `stderr` when given. On a nonzero exit, {@link ProcessExitError} holds
   * standard output in `output` and, without `stderr`, standard error in `stderr`.
   */
  async output(options) {
    refuseStreams("output", options, ["stdout", "console"]);
    const { stderr: sink, ...rest } = options ?? {};
    const stderrWriter = sink && new SinkWriter(sink);
    const stdout = [];
    const stderr = [];
    try {
      const exit = await runProcess(
        this.processes,
        this.args,
        this.options("output", rest),
        (stream, bytes) => {
          if (stream !== "stderr") stdout.push(bytes);
          else if (stderrWriter) return stderrWriter.write(bytes);
          else stderr.push(bytes);
        }
      );
      const output = Buffer.concat(stdout);
      if (exit.exitCode !== 0)
        throw new ProcessExitError(exit, {
          output,
          stderr: stderrWriter ? void 0 : Buffer.concat(stderr)
        });
      return output;
    } finally {
      stderrWriter?.release();
    }
  }
  /**
   * Collects stdout and stderr in stream order.
   * On a nonzero exit, {@link ProcessExitError.output} holds the collected bytes.
   */
  async combinedOutput(options) {
    refuseStreams("combinedOutput", options, ["stdout", "stderr", "console"]);
    const buffers = [];
    const exit = await runProcess(
      this.processes,
      this.args,
      this.options("combinedOutput", options),
      (_stream, bytes) => {
        buffers.push(bytes);
      }
    );
    const output = Buffer.concat(buffers);
    if (exit.exitCode !== 0) throw new ProcessExitError(exit, { output });
    return output;
  }
  /** The call's options over the command's defaults, after the command's refusals. */
  options(method, options) {
    if (this.refusal) throw this.refusal;
    if (this.needsTerminal && !options?.pty)
      throw new NoPtyError(
        `${method}: the command needs a pseudo-terminal; pass pty with its size, or a console`
      );
    return { ...this.defaults, ...options };
  }
};
function refuseStreams(method, options, returned) {
  for (const stream of returned)
    if (options && stream in options && options[stream] !== void 0)
      throw new SandboxError(
        `${method}: ${stream} is not an option of ${method}()`,
        { code: "invalid_argument" }
      );
}
var KitCommands = class {
  session;
  interactiveSession;
  commands;
  bind;
  /** @internal */
  constructor(processes, commands) {
    this.commands = structuredClone(commands);
    const defaults2 = {
      user: this.commands.user,
      workingDir: this.commands.workingDir
    };
    this.bind = (field, argv, needsTerminal, value) => {
      const refusal = !argv?.length ? new NotDeclaredError(field) : value && refusedValue(field, argv, value);
      const args = value && !refusal ? substitute(argv, value) : argv ?? [];
      return new SandboxCommand(
        processes,
        args,
        defaults2,
        needsTerminal,
        refusal
      );
    };
    this.session = new Sessions(this.bind, this.commands.sessions);
    this.interactiveSession = new InteractiveSessions(
      this.bind,
      this.commands.interactiveSessions
    );
  }
  entrypoint() {
    return this.bind("commands.entrypoint", this.commands.entrypoint, false);
  }
  /** The interactive command requires a PTY. */
  interactive() {
    return this.bind("commands.interactive", this.commands.interactive, true);
  }
};
var Sessions = class {
  /** @internal */
  constructor(bind, verbs, field = "commands.sessions", needsTerminal = false) {
    this.verbs = verbs;
    this.field = field;
    this.needsTerminal = needsTerminal;
    this.bind = bind;
  }
  verbs;
  field;
  needsTerminal;
  /** @internal */
  bind;
  /** Substitutes the prompt into the kit's declared arguments without shell quoting. */
  prompt(prompt) {
    return this.bind(
      `${this.field}.prompt`,
      this.verbs?.prompt,
      this.needsTerminal,
      {
        placeholder: "{{.Prompt}}",
        name: "prompt",
        value: prompt
      }
    );
  }
  /** Binds the resume command without starting a process. Use IDs returned by `list()`. */
  resume(sessionId) {
    return this.bind(
      `${this.field}.resume`,
      this.verbs?.resume,
      this.needsTerminal,
      {
        placeholder: "{{.SessionID}}",
        name: "session id",
        value: sessionId
      }
    );
  }
  continue() {
    return this.bind(
      `${this.field}.continue`,
      this.verbs?.continue,
      this.needsTerminal
    );
  }
  /** Runs the kit's listing command and reads one session ID per line, without a PTY. */
  async list(options) {
    const command = this.bind(`${this.field}.list`, this.verbs?.list, false);
    const stdout = Buffer.from(await command.output(options)).toString("utf8");
    return stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  }
};
var InteractiveSessions = class extends Sessions {
  /** @internal */
  constructor(bind, verbsForTerminal) {
    super(bind, verbsForTerminal, "commands.interactive_sessions", true);
    this.verbsForTerminal = verbsForTerminal;
  }
  verbsForTerminal;
  new() {
    return this.bind(
      "commands.interactive_sessions.new_session",
      this.verbsForTerminal?.newSession,
      true
    );
  }
  picker() {
    return this.bind(
      "commands.interactive_sessions.session_picker",
      this.verbsForTerminal?.sessionPicker,
      true
    );
  }
};
function substitute(argv, value) {
  return argv.map(
    (arg) => arg.replaceAll(value.placeholder, () => value.value)
  );
}
function refusedValue(field, argv, { placeholder, name, value }) {
  const index = argv.findIndex((arg) => arg.includes(placeholder));
  if (index < 0) return void 0;
  let reason;
  if (!value.trim()) reason = `the ${name} is blank`;
  else if (value.includes("\0")) reason = `the ${name} holds a NUL byte`;
  else if (value.startsWith("-") && argv.some(
    (arg, i) => arg === placeholder && !argv.slice(0, i).includes("--")
  ))
    reason = `the ${name} starts with "-" and fills a whole argument with no "--" before it, so the command would read it as an option`;
  return reason === void 0 ? void 0 : new SandboxError(`${field}: ${reason}`, { code: "invalid_argument" });
}
var Size = class _Size {
  constructor(name, cpus, memoryMib) {
    this.name = name;
    this.cpus = cpus;
    this.memoryMib = memoryMib;
    Object.freeze(this);
  }
  name;
  cpus;
  memoryMib;
  /** 1 CPU, 2048 MiB. */
  static micro = new _Size("micro", 1, 2048);
  /** 2 CPUs, 4096 MiB. */
  static small = new _Size("small", 2, 4096);
  /** 4 CPUs, 8192 MiB. */
  static medium = new _Size("medium", 4, 8192);
  /** 8 CPUs, 16384 MiB. */
  static large = new _Size("large", 8, 16384);
  /** 16 CPUs, 32768 MiB. */
  static xl = new _Size("xl", 16, 32768);
  /** 32 CPUs, 65536 MiB. */
  static xxl = new _Size("xxl", 32, 65536);
  /** The size's name, such as `small`. */
  toString() {
    return this.name;
  }
};
function mapRules(rules) {
  return rules.map((rule) => ({ network: rule.network, layer: rule.layer }));
}
var NetworkPolicyCalls = class {
  constructor(transport, sandboxId, features) {
    this.transport = transport;
    this.sandboxId = sandboxId;
    this.features = features;
  }
  transport;
  sandboxId;
  features;
  async get(options) {
    await this.features.requireAction("networkpolicy.get", options?.signal);
    const { data, response } = await this.transport.json(
      (client2) => getNetworkPolicy({
        client: client2,
        path: { sandbox_id: this.sandboxId },
        signal: options?.signal
      })
    );
    return {
      etag: extractETag(response, data.etag) ?? "",
      effective: {
        mode: data.effective.mode || void 0,
        allowNetworks: mapRules(data.effective.allow_networks),
        denyNetworks: mapRules(data.effective.deny_networks)
      }
    };
  }
  async fetchPage(options, pageCursor) {
    const query = policyLogQuery(options, pageCursor);
    await this.features.requireAction(
      "networkpolicy.list_sandbox_policy_logs",
      options?.signal
    );
    const { data } = await this.transport.json(
      (client2) => listSandboxPolicyLogs({
        client: client2,
        path: { sandbox_id: this.sandboxId },
        query,
        signal: options?.signal
      })
    );
    return mapPolicyLogPage(data);
  }
  list(options) {
    return readPolicyLogs((pageCursor) => this.fetchPage(options, pageCursor));
  }
  follow(options) {
    return followPolicyLogs((filters) => this.list(filters), options);
  }
};
function checkPortNumber(port) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new SandboxError(
      "Port number must be an integer between 1 and 65535"
    );
  }
}
function mapPort(raw, response) {
  const etag = response ? extractETag(response, raw.etag) : raw.etag;
  const bindings = raw.bindings.map((b) => ({
    hostIp: b.host_ip,
    hostPort: b.host_port,
    protocol: b.protocol,
    url: b.url,
    name: b.name
  }));
  return {
    number: raw.number,
    // The spec types it as text; like Go, the SDK reads it as a PortProtocol.
    protocol: raw.protocol,
    url: raw.url,
    etag,
    bindings
  };
}
var Port = class {
  /** @internal */
  constructor(ports, snapshot) {
    this.ports = ports;
    this.snapshot = snapshot;
    this.number = snapshot.number;
    this.protocol = snapshot.protocol;
    this.url = snapshot.url;
    this.etag = snapshot.etag;
    this.bindings = snapshot.bindings;
  }
  ports;
  snapshot;
  number;
  protocol;
  url;
  etag;
  bindings;
  /** Copies the cached bindings without contacting the API. */
  info() {
    return structuredClone(this.snapshot);
  }
  /** Fetches current bindings without changing this snapshot. */
  async refresh(options) {
    return this.ports.get(this.number, options);
  }
  /** Removes the published binding without stopping the process listening on the port. */
  async delete(options) {
    await this.ports.delete(this.number, options);
  }
};
var PortCalls = class {
  constructor(transport, sandboxId, features = new FeaturesClient(transport)) {
    this.transport = transport;
    this.sandboxId = sandboxId;
    this.features = features;
  }
  transport;
  sandboxId;
  features;
  /**
   * Makes a sandbox port reachable through deployment-assigned bindings. The returned URL may be absent.
   */
  async create(portNumber, options) {
    checkPortNumber(portNumber);
    const entry = await this.features.requireAction(
      "port.create",
      options?.signal
    );
    const idempotencyKey = resolveReplayKey(
      "port.create",
      entry,
      options?.idempotencyKey
    );
    const body = {
      number: portNumber
    };
    const { data, response } = await this.transport.json(
      (client2) => createPort({
        client: client2,
        path: { sandbox_id: this.sandboxId },
        headers: { "Idempotency-Key": idempotencyKey },
        body,
        signal: options?.signal
      }),
      idempotencyKey
    );
    return new Port(this, mapPort(data, response));
  }
  async get(portNumber, options) {
    checkPortNumber(portNumber);
    await this.features.requireAction("port.get", options?.signal);
    const { data, response } = await this.transport.json(
      (client2) => getPort({
        client: client2,
        path: {
          sandbox_id: this.sandboxId,
          port_number: portNumber
        },
        signal: options?.signal
      })
    );
    return new Port(this, mapPort(data, response));
  }
  /**
   * Pass `nextPageCursor` as `pageCursor` with the same filters and ordering.
   */
  async listPage(options, pageCursor) {
    const filter = buildFilter({ protocol: options?.protocol });
    await this.features.requireAction("port.list", options?.signal);
    const { data } = await this.transport.json(
      (client2) => listPorts({
        client: client2,
        path: { sandbox_id: this.sandboxId },
        query: {
          limit: options?.limit && options.limit > 0 ? options.limit : void 0,
          page_cursor: pageCursor || void 0,
          filter: filter || void 0,
          order_by: options?.orderBy
        },
        signal: options?.signal
      })
    );
    return {
      items: data.ports.map((p) => new Port(this, mapPort(p))),
      nextPageCursor: data.next_page_cursor,
      totalCount: data.total_count
    };
  }
  /**
   * Fetches pages on demand.
   */
  list(options) {
    const snapshot = { ...options };
    return pages((pageCursor) => this.listPage(snapshot, pageCursor));
  }
  /**
   * Unpublishes a port; an unpublished port succeeds. A 404 means the sandbox is gone.
   */
  async delete(portNumber, options) {
    checkPortNumber(portNumber);
    await this.features.requireAction("port.delete", options?.signal);
    const { error, response } = await this.transport.request(
      (client2) => deletePort({
        client: client2,
        path: {
          sandbox_id: this.sandboxId,
          port_number: portNumber
        },
        signal: options?.signal
      })
    );
    if (error !== void 0 || !response.ok)
      throw toSandboxApiError(response, error);
  }
};
var SANDBOXES_WS_SUBPROTOCOL = "sandboxes.v1";
var TokenError = class extends Error {
  constructor(cause) {
    super("Could not obtain a token for the interact connection", { cause });
    this.name = "TokenError";
  }
};
var HandshakeError = class extends Error {
  constructor(requestId, answered, detail, options) {
    super(`Interact handshake (request id ${requestId}): ${detail}`, options);
    this.requestId = requestId;
    this.answered = answered;
    this.name = "HandshakeError";
  }
  requestId;
  answered;
};
async function openApiWebSocket(options) {
  const { target, path, tokenCache, signal } = options;
  signal?.throwIfAborted();
  let requestId = randomUUID2();
  const headers = {
    "User-Agent": USER_AGENT,
    "X-Request-Id": requestId
  };
  if (target.mode === "cloud" && tokenCache) {
    try {
      headers["Authorization"] = `Bearer ${await tokenCache.getToken(signal)}`;
    } catch (error) {
      signal?.throwIfAborted();
      throw new TokenError(error);
    }
  }
  const wsOptions = { headers };
  let wsUrl;
  let socket;
  const socketPath = target.mode === "local" ? target.socketPath : void 0;
  if (socketPath) {
    wsUrl = `ws://localhost${path}`;
    wsOptions.createConnection = () => socket = connectLocalDaemon(socketPath);
  } else {
    const parsed = new URL(target.baseUrl);
    const wsProtocol = parsed.protocol === "https:" ? "wss:" : "ws:";
    wsUrl = `${wsProtocol}//${parsed.host}${parsed.pathname.replace(/\/$/, "")}${path}`;
  }
  signal?.throwIfAborted();
  return new Promise((resolve, reject) => {
    const ws = new wrapper_default(wsUrl, [SANDBOXES_WS_SUBPROTOCOL], wsOptions);
    const onAbort = () => {
      cleanup();
      ws.once("error", () => {
      });
      ws.terminate();
      reject(signal?.reason ?? new DOMException("Aborted", "AbortError"));
    };
    const onUpgrade = (res) => {
      const answered = res.headers["x-request-id"];
      if (typeof answered === "string" && answered) requestId = answered;
    };
    const onOpen = () => {
      cleanup();
      if (ws.protocol !== SANDBOXES_WS_SUBPROTOCOL) {
        ws.terminate();
        reject(
          new HandshakeError(
            requestId,
            true,
            `server selected subprotocol "${ws.protocol}"`
          )
        );
        return;
      }
      resolve({ ws, path, requestId });
    };
    const onError = (err) => {
      cleanup();
      const cause = socketPath ? localDaemonError(socketPath, socket, err) : err;
      reject(
        new HandshakeError(
          requestId,
          false,
          cause instanceof Error ? cause.message : String(cause),
          { cause }
        )
      );
    };
    const onUnexpectedResponse = (_req, res) => {
      cleanup();
      res.resume();
      ws.once("error", () => {
      });
      ws.terminate();
      const answered = res.headers["x-request-id"];
      if (typeof answered === "string" && answered) requestId = answered;
      reject(
        new HandshakeError(
          requestId,
          true,
          `the server answered HTTP ${res.statusCode ?? 0} instead of upgrading`
        )
      );
    };
    const cleanup = () => {
      signal?.removeEventListener("abort", onAbort);
      ws.off("upgrade", onUpgrade);
      ws.off("open", onOpen);
      ws.off("error", onError);
      ws.off("unexpected-response", onUnexpectedResponse);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    ws.once("upgrade", onUpgrade);
    ws.once("open", onOpen);
    ws.once("error", onError);
    ws.once("unexpected-response", onUnexpectedResponse);
  });
}
var OutputReader = class {
  readable;
  held;
  taken;
  wanting = false;
  ending;
  constructor() {
    this.readable = new Readable3({
      highWaterMark: 0,
      read: () => this.pull()
    });
    this.readable.once("close", () => this.release());
  }
  /** Hands `chunk` to the consumer; the promise, if any, settles once the consumer took it. */
  offer(chunk) {
    if (!chunk.length || this.readable.destroyed || this.ending)
      return void 0;
    if (this.wanting) {
      this.wanting = false;
      this.readable.push(chunk);
      return void 0;
    }
    this.held = chunk;
    return new Promise((resolve) => this.taken = resolve);
  }
  /** Ends the stream, with `error` if given, once the consumer has read what it holds. */
  end(error) {
    if (this.ending || this.readable.destroyed) return;
    this.ending = { error };
    if (this.wanting) this.finish();
  }
  pull() {
    if (this.held) {
      const chunk = this.held;
      this.held = void 0;
      this.readable.push(chunk);
      this.release();
    } else if (this.ending) {
      this.finish();
    } else {
      this.wanting = true;
    }
  }
  finish() {
    this.wanting = false;
    const error = this.ending?.error;
    if (error) this.readable.destroy(error);
    else this.readable.push(null);
  }
  /** Lets the attachment move on: the held chunk was taken, or the consumer closed the stream. */
  release() {
    const taken = this.taken;
    this.taken = void 0;
    taken?.();
  }
};
var MAX_SEQUENCE = (1n << 64n) - 1n;
var OUTPUT_PAGE_BYTES = 512 * 1024;
async function* followProcessOutput(attach, options = {}) {
  var _stack = [];
  try {
    const { streams, resumeFrom, ...rest } = options;
    const session = __using(_stack, await attach({
      ...rest,
      resumeFrom: resumeFrom === "0" ? void 0 : resumeFrom
    }), true);
    for await (const event of session) {
      options.signal?.throwIfAborted();
      if (event.type === "exited") return;
      if (event.type !== "output") continue;
      if (!streams?.length || streams.includes(event.stream)) yield event;
      else if (event.stream === "pty") throw new PtyOutputError();
    }
  } catch (_) {
    var _error = _, _hasError = true;
  } finally {
    var _promise = __callDispose(_stack, _error, _hasError);
    _promise && await _promise;
  }
}
function sequence(value) {
  if (typeof value !== "string" || !/^[0-9]{1,20}$/.test(value) || BigInt(value) > MAX_SEQUENCE) {
    throw new SandboxError("Invalid process output sequence");
  }
  return BigInt(value);
}
var ProcessOutput = class {
  /** @internal */
  chunks;
  /** Last delivered sequence, or the starting cursor when no new output was available. */
  position;
  /** Present only after all available output has been read and the process has exited. */
  exited;
  /** @internal */
  constructor(init) {
    this.chunks = [...init.chunks];
    this.position = init.position;
    this.exited = init.exited;
  }
  /** The bytes of standard output. */
  stdout() {
    return joinChunks(this.chunks.filter((chunk) => chunk.stream === "stdout"));
  }
  /** The bytes of standard error. */
  stderr() {
    return joinChunks(this.chunks.filter((chunk) => chunk.stream === "stderr"));
  }
  /** Every chunk's bytes in order; the only view of a pseudo-terminal's output. */
  combined() {
    return joinChunks(this.chunks);
  }
};
function joinChunks(chunks) {
  const joined = new Uint8Array(
    chunks.reduce((size, chunk) => size + chunk.data.length, 0)
  );
  let offset = 0;
  for (const { data } of chunks) {
    joined.set(data, offset);
    offset += data.length;
  }
  return joined;
}
async function collectOutput(readPage, options = {}) {
  const { signal } = options;
  let cursor = sequence(options.resumeFrom ?? "0");
  let position = cursor;
  let positioned = cursor > 0n;
  let received = positioned;
  const chunks = [];
  const partial = () => new ProcessOutput({ chunks, position: position.toString() });
  try {
    for (; ; ) {
      signal?.throwIfAborted();
      const page = await readPage({
        signal,
        resumeFrom: cursor === 0n ? void 0 : cursor.toString()
      });
      if (positioned && page.retention && sequence(page.retention.oldestAvailableCursor) > cursor) {
        throw new ProcessOutputLostError(partial());
      }
      const before = chunks.length;
      for (const chunk of page.chunks) {
        const current2 = sequence(chunk.streamSequence);
        if (received && current2 <= position) continue;
        chunks.push(chunk);
        position = current2;
        received = true;
      }
      cursor = sequence(page.nextResumeFrom);
      if (chunks.length === before) {
        return new ProcessOutput({
          chunks,
          position: position.toString(),
          exited: page.exited
        });
      }
      positioned = true;
    }
  } catch (error) {
    if (error instanceof ProcessOutputLostError) throw error;
    if (cursor > 0n && error instanceof SandboxApiError && error.isFailedPrecondition) {
      throw new ProcessOutputLostError(partial(), { cause: error });
    }
    throw new ProcessOutputError(
      "Could not finish reading process output",
      partial(),
      { cause: error }
    );
  }
}
var MAX_QUEUED_EVENTS = 16;
var STDIN_FRAME_BYTES = 64 * 1024;
var IDLE_MS = 6e4;
function send(ws, frame) {
  return new Promise((resolve, reject) => {
    ws.send(JSON.stringify(frame), (err) => err ? reject(err) : resolve());
  });
}
function isSessionExpired(error) {
  return error instanceof SandboxApiError && error.code === "deadline_exceeded" && error.details?.reason === "SESSION_EXPIRED";
}
function asError2(cause) {
  return cause instanceof Error ? cause : new SandboxError("Process session failed", { cause });
}
var Attachment = class _Attachment {
  constructor(id, dialer, retry, options) {
    this.id = id;
    this.dialer = dialer;
    this.retry = retry;
    this.options = options;
    if (options.resumeFrom !== void 0)
      this.cursor = sequence(options.resumeFrom);
    options.signal?.throwIfAborted();
    options.signal?.addEventListener("abort", this.abort, { once: true });
  }
  id;
  dialer;
  retry;
  options;
  controller = new AbortController();
  queue = [];
  waiters = [];
  form;
  /** Settles once the exit is taken, the attachment fails, or the caller closes it. */
  settle;
  settled = new Promise((resolve) => {
    this.settle = resolve;
  });
  closed = false;
  stdinStream;
  exit;
  failure;
  ws;
  ready;
  idle;
  paused = false;
  backlogged = false;
  idleExpired = false;
  failures = 0;
  cursor;
  last;
  size;
  eofSent = false;
  writes = Promise.resolve();
  disconnected;
  abort = () => {
    this.stop();
    this.finish(asError2(this.options.signal?.reason));
  };
  /** The caller closed or aborted the attachment. */
  stoppedByCaller = false;
  /** The connection is over and no output is left to read. */
  outputOver = false;
  /** Readers' waits for a chunk to be taken, ended early by a stop or the end of the output. */
  endWaiters = /* @__PURE__ */ new Set();
  /** @internal */
  static async open(id, dialer, retry, options = {}) {
    const session = new _Attachment(id, dialer, retry, { ...options });
    session.ready = session.connect();
    try {
      await session.ready;
      return session;
    } catch (error) {
      session.close();
      throw error;
    }
  }
  async connect(previous, healthy = false) {
    const { signal } = this.controller;
    let failure = previous;
    let firstDial = previous === void 0;
    for (; ; ) {
      signal.throwIfAborted();
      if (failure) {
        if (healthy) this.failures = 0;
        else this.failures++;
        if (this.failures >= this.retry.maxAttempts)
          throw new SandboxError(
            `Attach to process ${this.id}: ${this.failures} dials failed: ${failure.message}`,
            { cause: failure }
          );
        const immediate = healthy && isSessionExpired(failure);
        healthy = false;
        if (!immediate) {
          const delay = Math.min(
            this.retry.delayMs * 2 ** Math.max(0, this.failures - 1),
            this.retry.maxDelayMs
          );
          await sleepWithSignal(delay, signal);
        }
      }
      const resumeFrom = this.cursor?.toString();
      try {
        const connection = await this.dialer.dial({
          signal,
          resumeFrom
        });
        const { ws } = connection;
        if (signal.aborted) {
          ws.close();
          signal.throwIfAborted();
        }
        this.ws = ws;
        this.listen(connection, resumeFrom !== void 0);
        const frames = [
          send(ws, {
            attach: {
              process_id: this.id,
              resume_from: resumeFrom
            }
          })
        ];
        if (this.size) frames.push(send(ws, { resize: this.size }));
        if (this.eofSent) frames.push(send(ws, { close_stdin: true }));
        await Promise.all(frames);
        return;
      } catch (error) {
        signal.throwIfAborted();
        if (this.ws) {
          const socket = this.ws;
          this.ws = void 0;
          clearTimeout(this.idle);
          socket.terminate();
        }
        failure = await this.failedDial(error, firstDial, signal);
        firstDial = false;
      }
    }
  }
  /** Returns the failure of a dial worth repeating, or throws the error that ends the attachment. */
  async failedDial(error, firstDial, signal) {
    if (error instanceof TokenError && firstDial) throw error.cause;
    if (error instanceof HandshakeError && error.answered) {
      await this.dialer.readProcess(signal);
    }
    return asError2(error);
  }
  listen(connection, resumed) {
    const { ws } = connection;
    let failure;
    const before = this.last;
    const startedAt = Date.now();
    if (this.held) ws.pause();
    this.resetIdle(ws);
    ws.on("message", (raw, binary) => {
      if (ws !== this.ws || failure) return;
      this.resetIdle(ws);
      try {
        if (binary)
          throw new SandboxError("Received unexpected binary WebSocket frame");
        const frame = JSON.parse(raw.toString());
        this.receive(frame, connection, resumed);
      } catch (cause) {
        if (isSessionExpired(cause)) {
          failure = cause;
          ws.terminate();
        } else if (cause instanceof ProcessOutputLostError || cause instanceof SandboxApiError) {
          this.finish(cause);
        } else {
          this.finish(
            new SandboxError("Invalid process session frame", { cause })
          );
        }
      }
    });
    ws.on("error", (err) => {
      failure ??= err;
    });
    this.disconnected = new Promise(
      (resolve) => ws.once("close", resolve)
    );
    void this.disconnected.then(async () => {
      await this.ready.catch(() => {
      });
      if (ws !== this.ws || this.controller.signal.aborted) return;
      clearTimeout(this.idle);
      this.ws = void 0;
      this.cursor ??= 0n;
      const healthy = this.last !== before || Date.now() - startedAt >= Math.max(IDLE_MS, this.retry.maxDelayMs) && !this.idleExpired;
      this.ready = this.connect(
        failure ?? new SandboxError("Process session closed before process exited"),
        healthy
      );
      void this.ready.catch((error) => this.finish(asError2(error)));
    });
  }
  resetIdle(ws) {
    clearTimeout(this.idle);
    if (this.held) return;
    this.idleExpired = false;
    this.idle = setTimeout(() => {
      this.idleExpired = true;
      ws.terminate();
    }, IDLE_MS);
    this.idle.unref();
  }
  lost(cause) {
    return new ProcessOutputLostError(
      new ProcessOutput({ chunks: [], position: String(this.cursor ?? 0n) }),
      { cause }
    );
  }
  receive(frame, connection, resumed) {
    if ("chunk" in frame && frame.chunk) {
      const { stream, data, stream_sequence: seq } = frame.chunk;
      if (typeof data !== "string" || typeof stream !== "string")
        throw new SandboxError("Invalid output chunk");
      const value = sequence(seq);
      if (this.cursor !== void 0 && (this.last !== void 0 || resumed) && value <= this.cursor)
        return;
      this.cursor = value;
      this.last = seq;
      const bytes = Buffer.from(data, "base64");
      this.push({
        type: "output",
        stream,
        streamSequence: seq,
        data: new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      });
    } else if ("exited" in frame && frame.exited) {
      if (!Number.isInteger(frame.exited.exit_code))
        throw new SandboxError("Invalid process exit code");
      const exited = {
        type: "exited",
        exitCode: frame.exited.exit_code,
        reason: frame.exited.reason
      };
      if (!this.queue.some((event) => event.type === "output"))
        this.taken(exited);
      this.push(exited);
      this.finish();
    } else if ("retention" in frame && frame.retention) {
      const oldest = sequence(frame.retention.oldest_available_cursor);
      if (resumed && this.cursor !== void 0 && oldest > this.cursor)
        throw this.lost();
      this.cursor ??= oldest;
      this.push({
        type: "retention",
        oldestAvailableCursor: frame.retention.oldest_available_cursor,
        truncated: frame.retention.truncated
      });
    } else if ("heartbeat" in frame) {
      this.waiters.shift()?.({ type: "heartbeat" });
    } else if ("code" in frame && typeof frame.code === "string" && frame.code) {
      const error = new SandboxApiError({
        method: "GET",
        path: connection.path,
        statusCode: 0,
        code: frame.code,
        reason: frame.details?.reason,
        message: typeof frame.message === "string" ? frame.message : "",
        details: frame.details,
        requestId: connection.requestId
      });
      if (resumed && error.isFailedPrecondition) throw this.lost(error);
      throw error;
    }
  }
  /** @internal Last received output sequence, including chunks not yet consumed. */
  get lastSequence() {
    return this.last;
  }
  /**
   * The process's standard input; ending it closes standard input. Writes keep their order across
   * reconnects: one whose send failed is sent again on the next connection, and one sent is never
   * sent again.
   */
  stdin() {
    if (!this.stdinStream) {
      this.stdinStream = new Writable2({
        write: (chunk, _encoding, done) => {
          this.writeStdin(chunk).then(() => done(), done);
        },
        final: (done) => {
          this.enqueue({ close_stdin: true }).then(() => done(), done);
        }
      });
      this.stdinStream.on("error", () => {
      });
    }
    return this.stdinStream;
  }
  /** Sends standard input in frames of at most 64 KiB. */
  async writeStdin(data) {
    for (let at = 0; at < data.length; at += STDIN_FRAME_BYTES)
      await this.enqueue({
        stdin: Buffer.from(data.subarray(at, at + STDIN_FRAME_BYTES)).toString(
          "base64"
        )
      });
  }
  async resize(size) {
    return this.enqueue({ resize: { rows: size.rows, cols: size.cols } });
  }
  enqueue(frame) {
    const write = this.writes.then(async () => {
      for (; ; ) {
        if (this.controller.signal.aborted) throw this.unusable();
        await this.ready;
        const ws = this.ws;
        if (ws?.readyState !== wrapper_default.OPEN) {
          if (ws) await this.disconnected;
          continue;
        }
        try {
          await send(ws, frame);
        } catch {
          if (this.ws === ws) await this.disconnected;
          continue;
        }
        if ("resize" in frame) this.size = frame.resize;
        if ("close_stdin" in frame) this.eofSent = true;
        return;
      }
    });
    this.writes = write.catch(() => {
    });
    return write;
  }
  /**
   * Returns the process's exit. Without a form reading the output, it discards the output;
   * with one, it waits for the end without reading, so read that form to its end.
   */
  async wait() {
    if (this.form) await this.settled;
    else while (await this.next() !== void 0) ;
    return this.outcome();
  }
  /** The exit, or why the attachment ended without one. */
  outcome() {
    if (this.exit) return { ...this.exit };
    throw this.endError() ?? new SandboxError("Process session closed before process exited");
  }
  finish(error) {
    if (this.controller.signal.aborted) return;
    this.options.signal?.removeEventListener("abort", this.abort);
    this.failure = error;
    if (error) this.settle();
    this.controller.abort(error);
    this.checkOutputOver();
    clearTimeout(this.idle);
    const ws = this.ws;
    this.ws = void 0;
    ws?.close();
    for (const waiter of this.waiters.splice(0)) waiter(void 0);
  }
  /** Records the exit once every output event before it is taken. */
  taken(event) {
    if (event.type !== "exited" || this.exit) return;
    this.exit = { exitCode: event.exitCode, reason: event.reason };
    this.settle();
  }
  /**
   * Detaches without terminating the process. Cancels any pending reconnect and drops the events
   * not read yet; later reads and writes throw {@link AttachmentClosedError}.
   */
  close() {
    if (!this.exit && !this.failure) this.closed = true;
    this.queue.length = 0;
    this.stop();
    this.finish();
    this.settle();
  }
  /** Why the attachment takes no more writes: its failure, or its end. */
  unusable() {
    return (this.exit ? void 0 : this.failure) ?? new AttachmentClosedError();
  }
  async [Symbol.asyncDispose]() {
    this.close();
  }
  /** Yields every event until the process exits; throws why the attachment ended without an exit. */
  [Symbol.asyncIterator]() {
    this.take("iterator");
    return this.events();
  }
  async *events() {
    for (let event = await this.next(); event; event = await this.next())
      yield event;
    const failure = this.endError();
    if (failure) throw failure;
  }
  /** Why the attachment ended without an exit: its failure, or the caller's `close()`. */
  endError() {
    if (this.exit) return void 0;
    return this.failure ?? (this.closed ? new AttachmentClosedError() : void 0);
  }
  /** Every output stream's bytes in order, as one stream. */
  output() {
    this.take("output");
    const all = new OutputReader();
    void this.pump(() => all, [all], false);
    return all.readable;
  }
  /** Standard output; standard error is discarded. Fails with {@link PtyOutputError} on a pseudo-terminal. */
  stdout() {
    this.take("stdout");
    const stdout = new OutputReader();
    void this.pump(
      (stream) => stream === "stdout" ? stdout : void 0,
      [stdout],
      true
    );
    return stdout.readable;
  }
  /** Standard error; standard output is discarded. Fails with {@link PtyOutputError} on a pseudo-terminal. */
  stderr() {
    this.take("stderr");
    const stderr = new OutputReader();
    void this.pump(
      (stream) => stream === "stderr" ? stderr : void 0,
      [stderr],
      true
    );
    return stderr.readable;
  }
  /**
   * Standard output and standard error as two streams; read both, as a chunk waits until its
   * stream is read. Fails with {@link PtyOutputError} on a pseudo-terminal.
   */
  streams() {
    this.take("streams");
    const stdout = new OutputReader();
    const stderr = new OutputReader();
    void this.pump(
      (stream) => stream === "stdout" ? stdout : stream === "stderr" ? stderr : void 0,
      [stdout, stderr],
      true
    );
    return { stdout: stdout.readable, stderr: stderr.readable };
  }
  stop() {
    this.stoppedByCaller = true;
    this.notifyEnd();
  }
  checkOutputOver() {
    if (this.outputOver || !this.controller.signal.aborted || this.queue.some((event) => event.type === "output"))
      return;
    this.outputOver = true;
    this.notifyEnd();
  }
  notifyEnd() {
    for (const ended of [...this.endWaiters]) ended();
  }
  /** True when `taken` settled; false when the caller stopped the attachment or the output is over first. */
  waitForTaken(taken) {
    return new Promise((resolve) => {
      if (this.stoppedByCaller || this.outputOver) return resolve(false);
      const settle = (wasTaken) => {
        this.endWaiters.delete(ended);
        resolve(wasTaken);
      };
      const ended = () => settle(false);
      this.endWaiters.add(ended);
      void taken.then(() => settle(true));
    });
  }
  take(form2) {
    if (this.form) throw new OutputTakenError();
    this.form = form2;
  }
  /**
   * Hands each chunk, in order, to the reader of its stream. Each reader ends after the bytes it
   * was given are read, with the attachment's failure, if any.
   */
  async pump(routes, readers, refuses) {
    let route = routes;
    let refusePty = refuses;
    for (let event = await this.next(); event; event = await this.next()) {
      if (event.type !== "output") continue;
      if (event.stream === "pty" && refusePty) {
        const error = new PtyOutputError();
        for (const reader of readers) reader.end(error);
        route = () => void 0;
        refusePty = false;
        continue;
      }
      const taken = route(event.stream)?.offer(event.data);
      if (!taken) continue;
      if (!await this.waitForTaken(taken)) break;
    }
    if (!this.stoppedByCaller) while (await this.next()) ;
    const failure = this.endError();
    for (const reader of readers) reader.end(failure);
  }
  /** The next event, or undefined once the attachment has ended and its events are read. */
  next() {
    if (this.queue.length) {
      const event = this.queue.shift();
      this.taken(event);
      this.checkOutputOver();
      if (this.backlogged && this.queue.length < MAX_QUEUED_EVENTS) {
        this.backlogged = false;
        this.applyHold();
      }
      return Promise.resolve(event);
    }
    if (this.controller.signal.aborted) return Promise.resolve(void 0);
    return new Promise((resolve) => this.waiters.push(resolve));
  }
  /** Hands the event to a reader, or queues it; a full queue stops reading the socket until it drains. */
  push(event) {
    const waiter = this.waiters.shift();
    if (waiter) {
      this.taken(event);
      return waiter(event);
    }
    this.queue.push(event);
    if (!this.backlogged && this.queue.length >= MAX_QUEUED_EVENTS) {
      this.backlogged = true;
      this.applyHold();
    }
  }
  /** The socket is not read while a reader holds the output or the queue is full. */
  get held() {
    return this.paused || this.backlogged;
  }
  applyHold() {
    if (!this.ws) return;
    if (this.held) {
      clearTimeout(this.idle);
      this.ws.pause();
    } else {
      this.ws.resume();
      this.resetIdle(this.ws);
    }
  }
  /** @internal */
  async pauseOutputWhile(wait) {
    this.paused = true;
    this.applyHold();
    try {
      await wait();
    } finally {
      this.paused = false;
      this.applyHold();
    }
  }
};
async function runConsole(attachment, terminal, processId) {
  let restore;
  try {
    restore = terminal.makeRaw();
  } catch (cause) {
    attachment.close();
    throw new SandboxError("Could not put the console in raw mode", { cause });
  }
  const resize = (size) => void attachment.resize(size).catch(() => {
  });
  const sent = terminal.size();
  resize(sent);
  const unwatch = terminal.watchResizes(resize);
  const now = terminal.size();
  if (now.rows !== sent.rows || now.cols !== sent.cols) resize(now);
  let inputFailure;
  const onInputError = (cause) => {
    inputFailure ??= new SandboxError("Could not read the console", { cause });
    attachment.close();
  };
  const stdin = attachment.stdin();
  const ignoreOutputError = () => {
  };
  terminal.output.on("error", ignoreOutputError);
  terminal.input.on("error", onInputError);
  terminal.input.pipe(stdin);
  let failure;
  let failed = false;
  try {
    for await (const event of attachment) {
      if (event.type !== "output") continue;
      if (event.stream !== "pty")
        throw new NoPtyError(
          `Process ${processId} has no pseudo-terminal: it wrote to ${event.stream}`
        );
      try {
        await writeTo(terminal.output, event.data);
      } catch (cause) {
        throw new SandboxError("Could not write to the console", { cause });
      }
    }
    return await attachment.wait();
  } catch (error) {
    failed = true;
    failure = inputFailure ?? error;
    throw failure;
  } finally {
    unwatch();
    terminal.input.unpipe(stdin);
    terminal.input.off("error", onInputError);
    terminal.output.off("error", ignoreOutputError);
    terminal.input.pause();
    attachment.close();
    try {
      restore();
    } catch (cause) {
      const restoreFailure = new SandboxError("Could not restore the console", {
        cause
      });
      throw failed ? new AggregateError(
        [failure, restoreFailure],
        "The console session failed, and the console could not be restored"
      ) : restoreFailure;
    }
  }
}
var utf8Decoder = new TextDecoder("utf-8", { fatal: false });
var FOLLOWER_DIALS = 2;
function untilAborted(promise, signal) {
  if (!signal) return promise;
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", onAbort));
  });
}
function decodeBase64(b64) {
  if (!b64) return new Uint8Array(0);
  const buf = Buffer.from(b64, "base64");
  return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
}
function mapProcess(sandboxId, raw, response) {
  const etag = response ? extractETag(response, raw.etag) : raw.etag;
  return {
    id: raw.id,
    sandboxId,
    pid: raw.pid,
    tag: raw.tag,
    status: raw.status,
    createdAt: raw.created_at ? new Date(raw.created_at) : void 0,
    lastStreamSequence: raw.last_stream_sequence,
    receiptKind: raw.receipt_kind,
    exitCode: raw.exit_code,
    label: raw.label,
    etag
  };
}
var Process = class {
  /** @internal */
  constructor(processes, info) {
    this.processes = processes;
    this.#info = info;
  }
  processes;
  #info;
  /** The console `start()` bound to the process: whether it is still attached, and how it ended. */
  #console;
  get id() {
    return this.#info.id;
  }
  get sandboxId() {
    return this.#info.sandboxId;
  }
  get pid() {
    return this.#info.pid;
  }
  get tag() {
    return this.#info.tag;
  }
  get status() {
    return this.#info.status;
  }
  get createdAt() {
    return structuredClone(this.#info.createdAt);
  }
  get lastStreamSequence() {
    return this.#info.lastStreamSequence;
  }
  get receiptKind() {
    return this.#info.receiptKind;
  }
  get exitCode() {
    return this.#info.exitCode;
  }
  get label() {
    return this.#info.label;
  }
  get etag() {
    return this.#info.etag;
  }
  /** Returns a copy of the cached metadata without contacting the API. */
  info() {
    return structuredClone(this.#info);
  }
  toJSON() {
    return this.info();
  }
  /** Reloads this handle's metadata from the API. */
  async refresh(options) {
    this.replaceState(await this.processes.readInfo(this.id, options));
  }
  /**
   * @internal Stores `next` unless this handle holds an exited state and `next` is not exited:
   * exited is terminal, so a read that overlapped the exit cannot undo it.
   */
  replaceState(next) {
    if (this.#info.status === "exited" && next.status !== "exited") return;
    this.#info = next;
  }
  /** Waits for the signal request, not for the process to exit. */
  async signal(signal, options) {
    return this.processes.signal(this.id, signal, options);
  }
  /**
   * Reads all currently available output without waiting for more. Resume with `position`.
   * @throws {@link ProcessOutputError} holding what was read when a read fails, or
   * {@link ProcessOutputLostError} if the requested output is no longer retained.
   */
  async readOutput(options) {
    return this.processes.readOutput(this.id, options);
  }
  /**
   * Polls until exit, after the console `start()` bound, if any, is restored; that console's
   * failure is the wait's. Aborting the wait does not send a signal to the process.
   */
  async wait(options) {
    if (this.#console) await untilAborted(this.#console.ended, options?.signal);
    return this.processes.wait(this, options);
  }
  /**
   * Binds `console` in raw mode to the process, which must be on a pseudo-terminal, until it
   * exits, and returns the exit. The console is restored before this returns.
   * @throws {@link NoPtyError} if the process writes to stdout or stderr.
   */
  async attachConsole(console, options) {
    if (this.#console?.attached)
      throw new SandboxError(
        `The console that start() bound to process ${this.id} is still attached`,
        { code: "invalid_argument" }
      );
    return runConsole(await this.attach(options), console, this.id);
  }
  /**
   * @internal Binds `console` in the background until the exit or the abort of `signal`; an
   * abort is not a failure of the binding.
   */
  bindConsole(console, signal) {
    const binding = { attached: true, ended: Promise.resolve() };
    binding.ended = (async () => {
      try {
        await runConsole(await this.attach({ signal }), console, this.id);
      } catch (error) {
        if (!(signal?.aborted && error === signal.reason)) throw error;
      } finally {
        binding.attached = false;
      }
    })();
    binding.ended.catch(() => {
    });
    this.#console = binding;
  }
  /** @internal Settles once the console `start()` bound is restored, however it ended. */
  async consoleRestored() {
    await this.#console?.ended.catch(() => {
    });
  }
  /** Streams output over WebSocket until exit. Breaking the loop detaches without stopping the process. */
  followOutput(options) {
    return this.processes.followOutput(this.id, options);
  }
  /**
   * Opens an interactive WebSocket session attached to this process.
   * Automatically performs the `attach` handshake frame.
   */
  async attach(options) {
    return this.processes.attach(this.id, options);
  }
};
var ProcessCalls = class {
  constructor(transport, sandboxId, pollIntervalMs = 1e3, features = new FeaturesClient(transport)) {
    this.transport = transport;
    this.sandboxId = sandboxId;
    this.pollIntervalMs = pollIntervalMs;
    this.features = features;
  }
  transport;
  sandboxId;
  pollIntervalMs;
  features;
  /**
   * Runs an argument vector without a shell. Nonzero exit codes are returned, not thrown.
   * Buffers both streams until exit. Use `start()` and `attach()` for large output.
   */
  async exec(cmd, options) {
    const stdout = [];
    const stderr = [];
    const exit = await runProcess(this, cmd, options ?? {}, (stream, data) => {
      (stream === "stderr" ? stderr : stdout).push(data);
    });
    const stdoutBytes = Buffer.concat(stdout);
    const stderrBytes = Buffer.concat(stderr);
    return {
      exitCode: exit.exitCode,
      stdout: utf8Decoder.decode(stdoutBytes),
      stderr: utf8Decoder.decode(stderrBytes),
      stdoutBytes,
      stderrBytes
    };
  }
  /**
   * Returns after startup without waiting for exit or opening a session. Use `pty` for terminal programs.
   */
  async start(cmd, options) {
    if (!cmd[0])
      throw new SandboxError("Starting a process needs a command name");
    if (options?.env && Object.hasOwn(options.env, ""))
      throw new SandboxError(
        "Starting a process: env holds a variable with an empty name",
        { code: "invalid_argument" }
      );
    const idempotencyKey = resolveIdempotencyKey(options?.idempotencyKey);
    const terminal = options?.pty;
    const env = terminal ? { TERM: "xterm-256color", ...options?.env } : { ...options?.env };
    const body = {
      cmd: [...cmd],
      env: Object.keys(env).length ? env : void 0,
      working_dir: options?.workingDir || void 0,
      user: options?.user || void 0,
      pty: terminal && {
        initial_size: { rows: terminal.rows, cols: terminal.cols }
      },
      tag: options?.tag || void 0,
      label: options?.label || void 0
    };
    await this.features.requireAction("process.start", options?.signal);
    const { data, response } = await this.transport.json(
      (client2) => startProcess({
        client: client2,
        path: { sandbox_id: this.sandboxId },
        headers: { "Idempotency-Key": idempotencyKey },
        body,
        signal: options?.signal
      }),
      idempotencyKey
    );
    return new Process(this, mapProcess(this.sandboxId, data, response));
  }
  async get(processId, options) {
    return new Process(this, await this.readInfo(processId, options));
  }
  /** @internal */
  async readInfo(processId, options) {
    await this.features.requireAction("process.get", options?.signal);
    return this.readIfChanged(processId, void 0, options);
  }
  async readIfChanged(processId, etag, options) {
    const { data, error, response } = await this.transport.request(
      (client2) => getProcess({
        client: client2,
        path: { sandbox_id: this.sandboxId, process_id: processId },
        headers: etag ? { "If-None-Match": formatIfMatch(etag) } : void 0,
        signal: options?.signal
      })
    );
    if (etag && response.status === 304) return void 0;
    if (error !== void 0 || !data) throw toSandboxApiError(response, error);
    return mapProcess(this.sandboxId, data, response);
  }
  /** Pass `nextPageCursor` as `pageCursor` with the same filters and ordering. */
  async listPage(options, pageCursor) {
    await this.features.requireAction("process.list", options?.signal);
    const { data } = await this.transport.json(
      (client2) => listProcesses({
        client: client2,
        path: { sandbox_id: this.sandboxId },
        query: {
          limit: options?.limit,
          page_cursor: pageCursor || void 0,
          order_by: options?.orderBy,
          filter: buildFilter({ status: options?.status, tag: options?.tag })
        },
        signal: options?.signal
      })
    );
    return {
      items: data.processes.map(
        (item) => new Process(this, mapProcess(this.sandboxId, item))
      ),
      nextPageCursor: data.next_page_cursor,
      totalCount: data.total_count
    };
  }
  /** Fetches pages on demand. */
  list(options) {
    const snapshot = { ...options };
    return pages((pageCursor) => this.listPage(snapshot, pageCursor));
  }
  /** Waits for the signal request, not for the process to exit. */
  async signal(id, signal, options) {
    await this.features.requireAction("process.signal", options?.signal);
    const { error, response } = await this.transport.request(
      (client2) => signalProcess({
        client: client2,
        path: { sandbox_id: this.sandboxId, process_id: id },
        body: { signal },
        signal: options?.signal
      })
    );
    if (!response.ok) throw toSandboxApiError(response, error);
  }
  /** Drains currently available pages. A failed read throws {@link ProcessOutputError} with what it read. */
  async readOutput(id, options) {
    await this.features.requireAction("process.get_output", options?.signal);
    return collectOutput((page) => this.fetchOutputPage(id, page), options);
  }
  /** Retries a disconnected stream once, resuming after the last received chunk. */
  followOutput(id, options) {
    return followProcessOutput((attach) => this.follow(id, attach), options);
  }
  /** @internal Attaches to read output without writing to the process; a failed dial or a lost connection is dialled again once. */
  async follow(id, options) {
    await this.requireInteraction(options);
    return this.openSession(id, options, FOLLOWER_DIALS);
  }
  async fetchOutputPage(id, options) {
    const { data } = await this.transport.json(
      (client2) => getProcessOutput({
        client: client2,
        path: { sandbox_id: this.sandboxId, process_id: id },
        query: {
          resume_from: options?.resumeFrom,
          max_bytes: OUTPUT_PAGE_BYTES
        },
        signal: options?.signal
      }),
      void 0,
      { largeAnswer: true }
    );
    return {
      chunks: data.chunks.map((chunk) => {
        const bytes = decodeBase64(chunk.data);
        return {
          type: "output",
          data: bytes,
          stream: chunk.stream,
          streamSequence: chunk.stream_sequence
        };
      }),
      nextResumeFrom: data.next_resume_from,
      exited: data.exited && {
        exitCode: data.exited.exit_code,
        reason: data.exited.reason
      },
      retention: data.retention && {
        type: "retention",
        oldestAvailableCursor: data.retention.oldest_available_cursor,
        truncated: data.retention.truncated
      }
    };
  }
  /**
   * @internal Polls with the handle's revision until the process exits, then stores the exited state.
   * The server answers 304 while the process is unchanged.
   */
  async wait(process2, options) {
    const signal = options?.signal;
    await this.features.requireAction("process.get_output", signal);
    if (process2.status === "exited")
      return this.exitFromOutput(
        process2.id,
        process2.lastStreamSequence,
        options
      );
    await this.features.requireAction("process.get", signal);
    let etag = process2.etag;
    for (; ; ) {
      signal?.throwIfAborted();
      const read = await this.readIfChanged(process2.id, etag, options);
      if (read) {
        etag = read.etag;
        if (read.status === "exited") {
          const exit = await this.exitFromOutput(
            process2.id,
            read.lastStreamSequence,
            options
          );
          process2.replaceState(read);
          return exit;
        }
      }
      await this.pollDelay(signal);
    }
  }
  async exitFromOutput(processId, lastStreamSequence, options) {
    const output = await this.fetchOutputPage(processId, {
      ...options,
      resumeFrom: lastStreamSequence === "0" ? void 0 : lastStreamSequence
    });
    if (!output.exited)
      throw new SandboxError(
        `Process ${processId} has exited but its output reports no exit`
      );
    return output.exited;
  }
  pollDelay(signal) {
    return sleepWithSignal(this.pollIntervalMs, signal);
  }
  /** @internal Checks that the deployment serves an attachment of these options; checked once per attachment, not per dial. */
  async requireInteraction(options) {
    const entry = await this.features.requireAction(
      "process.interact",
      options?.signal
    );
    if (entry?.resume === "unsupported" && options?.resumeFrom !== void 0) {
      throw new NotSupportedError("process.interact", "resume");
    }
  }
  /**
   * Attaches to a process over WebSocket (`GET /v0/sandboxes/{sandbox_id}/processes/{process_id}/interact`).
   */
  async attach(processId, options) {
    await this.requireInteraction(options);
    return this.openSession(
      processId,
      options,
      this.transport.retryPolicy.maxAttempts
    );
  }
  openSession(processId, options, maxAttempts) {
    const path = `/v0/sandboxes/${encodeURIComponent(this.sandboxId)}/processes/${encodeURIComponent(processId)}/interact`;
    const retry = this.transport.retryPolicy;
    return Attachment.open(
      processId,
      {
        dial: (attempt) => openApiWebSocket({
          target: this.transport.target,
          path,
          tokenCache: this.transport.tokenCache,
          signal: attempt.signal
        }),
        readProcess: (signal) => this.readInfo(processId, { signal })
      },
      { ...retry, maxAttempts: Math.min(retry.maxAttempts, maxAttempts) },
      options
    );
  }
};
function wholeSeconds(seconds) {
  return Math.min(Math.ceil(seconds), 2147483647);
}
function sandboxOperation(kind, id) {
  return {
    kind,
    resource: `/v0/sandboxes/${encodeURIComponent(id)}`,
    status: "succeeded"
  };
}
function commandInputs(input, options) {
  if (Array.isArray(input)) return [input, options];
  return [[], input ?? options];
}
function snapshotOptions({
  signal,
  credentials,
  size,
  ...input
}) {
  return {
    ...structuredClone(input),
    // A Size is immutable, and a clone would lose its class.
    ...size && { size },
    ...credentials && { credentials: copyCredentials(credentials) },
    ...signal && { signal }
  };
}
function createResources({ size, resources }) {
  const cpus = resources?.cpus ?? 0;
  const memory = resources?.memoryMib ?? 0;
  if (size !== void 0) {
    if (!(size instanceof Size))
      throw new SandboxError("size must be a Size, such as Size.small", {
        code: "invalid_argument"
      });
    if (cpus !== 0 || memory !== 0) {
      throw new SandboxError(
        "Use either size or explicit CPU and memory settings, not both"
      );
    }
    return { cpus: size.cpus, memory_mib: size.memoryMib };
  }
  if (cpus === 0 && memory === 0) return void 0;
  return { cpus: cpus || void 0, memory_mib: memory || void 0 };
}
function createInputs(options) {
  const inputs = [];
  if (options.storageMounts?.length) inputs.push("storage.host_path");
  if (options.credentials?.length) inputs.push("bindings.credentials");
  if (options.volumes?.length) inputs.push("bindings.volumes");
  if (options.onTimeout !== void 0) inputs.push("on_timeout");
  if (options.policyIds?.length) inputs.push("policy_ids");
  return inputs;
}
function mapSandboxSummary(raw) {
  return {
    id: raw.id,
    displayName: raw.display_name,
    status: raw.status,
    imageRef: raw.image_ref,
    kits: raw.kits,
    bindings: raw.bindings && {
      credentials: raw.bindings.credentials?.map(
        ({ service, secret_id, declared_by, outcome }) => ({
          service,
          secretId: secret_id,
          declaredBy: declared_by,
          outcome
        })
      ) ?? [],
      volumes: raw.bindings.volumes?.map(
        ({ path, volume_id, declared_by, outcome }) => ({
          path,
          volumeId: volume_id,
          declaredBy: declared_by,
          outcome
        })
      ) ?? []
    },
    createdAt: raw.created_at ? new Date(raw.created_at) : void 0,
    etag: raw.etag,
    onTimeout: raw.on_timeout,
    partial: true
  };
}
function mapSandbox(raw, response) {
  return {
    ...mapSandboxSummary(raw),
    etag: extractETag(response, raw.etag),
    environment: raw.environment,
    labels: raw.labels,
    ports: raw.ports?.map(({ sandbox_port, protocol, url }) => ({
      number: sandbox_port,
      protocol,
      url
    })),
    endpoint: raw.endpoint && {
      uri: raw.endpoint.uri,
      protocol: raw.endpoint.protocol,
      apiVersion: raw.endpoint.api_version,
      sandboxId: raw.endpoint.sandbox_id,
      audience: raw.endpoint.audience
    },
    failure: raw.failure && {
      reason: raw.failure.reason,
      message: raw.failure.message
    },
    partial: false
  };
}
function buildFilterString(options) {
  return buildFilter({
    display_name: options?.displayName,
    kit_name: options?.kitName,
    status: options?.status
  });
}
var Sandbox = class {
  /** @internal */
  constructor(client2, transport, snapshot, ownership, pollIntervalMs, features = new FeaturesClient(transport)) {
    this.client = client2;
    this.ownership = ownership;
    this.state = new HandleState(snapshot);
    this.id = snapshot.id;
    this.portCalls = new PortCalls(transport, snapshot.id, features);
    this.networkPolicyCalls = new NetworkPolicyCalls(
      transport,
      snapshot.id,
      features
    );
    this.processCalls = new ProcessCalls(
      transport,
      snapshot.id,
      pollIntervalMs,
      features
    );
  }
  client;
  ownership;
  id;
  state;
  get displayName() {
    return this.state.current.displayName;
  }
  get status() {
    return this.state.current.status;
  }
  portCalls;
  networkPolicyCalls;
  processCalls;
  /** Returns a deep copy of the sandbox's metadata snapshot. */
  info() {
    return this.state.info();
  }
  /**
   * Runs an argument vector without a shell. Nonzero exit codes are returned, not thrown.
   * Requires process start and WebSocket interaction. Use `spawn()` for large output.
   */
  async exec(cmd, options) {
    return this.processCalls.exec(cmd, options);
  }
  /**
   * Buffers stdout and stderr without invoking a shell. Pass options as the second argument to omit the argument list.
   * Use `spawn()` to stream output instead of buffering it in memory.
   * @throws {@link ProcessExitError} on nonzero exit; `output` and `stderr` hold the captured streams.
   */
  async execFile(file, argsOrOptions, options) {
    const [args, config] = commandInputs(argsOrOptions, options);
    const { cwd, ...execOptions } = config ?? {};
    const result = await this.exec([file, ...args], {
      ...execOptions,
      workingDir: cwd
    });
    if (result.exitCode !== 0)
      throw new ProcessExitError(result, {
        output: result.stdoutBytes,
        stderr: result.stderrBytes
      });
    return result;
  }
  /**
   * Returns immediately with piped stdio; listen for `error` to handle remote startup or transport failures.
   * Consume both output streams as the process runs. Use `command(...).start({ pty })` for a PTY.
   */
  spawn(file, argsOrOptions, options) {
    const [args, config] = commandInputs(argsOrOptions, options);
    return new SandboxChildProcess(this.processCalls, [file, ...args], config);
  }
  /** Binds arguments for later execution without starting a process. */
  command(name, ...args) {
    return new SandboxCommand(this.processCalls, [name, ...args]);
  }
  /**
   * Resolves the commands of the kit revisions installed in the sandbox. Rejects when the
   * installed revisions cannot be verified; then resolve the kits with `kits.resolve()` and
   * pass its commands to {@link kitCommandsFrom}.
   */
  async kitCommands(options) {
    return this.kitCommandsFrom(
      await this.client.installedKitCommands(
        this,
        this.ownership.requestedKits,
        options
      )
    );
  }
  /** Binds a supplied kit launch plan without checking it against the installed kits. */
  kitCommandsFrom(commands) {
    return new KitCommands(this.processCalls, commands);
  }
  /** Fetches full metadata into this handle. */
  async refresh(options) {
    await this.state.refresh(() => this.client.readInfo(this.id, options));
  }
  /** Makes a port of the sandbox reachable through bindings the deployment assigns. */
  async createPort(number, options) {
    return this.portCalls.create(number, options);
  }
  async port(number, options) {
    return this.portCalls.get(number, options);
  }
  /** Withdraws a published port; an absent port is an error. */
  async deletePort(number, options) {
    return this.portCalls.delete(number, options);
  }
  /** Fetches pages of published ports on demand. */
  ports(options) {
    return this.portCalls.list(options);
  }
  /** Pass `nextPageCursor` as `pageCursor` with the same filters and ordering. */
  async portsPage(options, pageCursor) {
    return this.portCalls.listPage(options, pageCursor);
  }
  /** Reads the network policy the sandbox is governed by; only the effective view is exposed. */
  async networkPolicy(options) {
    return this.networkPolicyCalls.get(options);
  }
  /**
   * Reads every page of the sandbox's policy log and returns the entries that match the filters, most recently seen first.
   * Without `lastSeenAtFrom` this is the whole retained log, which can be large.
   * An entry shows up about a minute after the traffic it records.
   */
  async policyLogs(options) {
    return this.networkPolicyCalls.list(options);
  }
  /**
   * The new and the changed entries of the sandbox's policy log, as a feed to read with `for await`; nothing runs before the iteration starts.
   * It reads the log at once, then every `intervalMs`, and reports an entry again when its count or last-seen time changed; within one read the oldest last-seen time comes first.
   * An entry shows up about a minute after the traffic it records, so a read looks back 5 minutes at most.
   * The feed ends when the loop is left or when a read fails, which throws out of the loop; aborting the signal throws the signal's reason.
   */
  followPolicyLogs(options) {
    return this.networkPolicyCalls.follow(options);
  }
  /** Reads a process of the sandbox by ID. Start one with {@link command}. */
  async process(id, options) {
    return this.processCalls.get(id, options);
  }
  /** Fetches pages of processes on demand. */
  processes(options) {
    return this.processCalls.list(options);
  }
  /** Pass `nextPageCursor` as `pageCursor` with the same filters and ordering. */
  async processesPage(options, pageCursor) {
    return this.processCalls.listPage(options, pageCursor);
  }
  apply(info) {
    const reportsBindings = !!info.bindings?.credentials.length || !!info.bindings?.volumes.length;
    const kept = this.state.current.bindings;
    this.state.update(
      reportsBindings || !kept ? info : { ...info, bindings: kept }
    );
    return this;
  }
  /** Waits for startup and updates this handle's status and ETag. */
  async start(options) {
    await (await this.beginStart(options)).wait(options);
  }
  /** Waits for shutdown and updates this handle's status and ETag. */
  async stop(options) {
    await (await this.beginStop(options)).wait(options);
  }
  /** Submits startup without polling. For an accepted operation, `wait()` refreshes this handle. */
  beginStart(options) {
    return this.client.beginTransition(
      "start",
      this,
      (info) => this.apply(info),
      options
    );
  }
  /** Submits shutdown without polling. For an accepted operation, `wait()` refreshes this handle. */
  beginStop(options) {
    return this.client.beginTransition(
      "stop",
      this,
      (info) => this.apply(info),
      options
    );
  }
  /** Submits forced deletion without polling. Call `operation.wait()` to confirm removal. */
  async beginDelete(options) {
    return this.client.beginDeleteInternal(
      this.id,
      this.client.precondition(this.state.current.etag),
      this.ownership,
      options
    );
  }
  /** With concurrency checks enabled, rejects an update if the server revision differs from this handle's ETag. */
  async update(patch, options) {
    this.apply(
      await this.client.updateInternal(
        this.id,
        this.state.current.etag,
        patch,
        options
      )
    );
  }
  /** Resets the deadline relative to now, rounding fractional seconds up. */
  async renewTimeout(timeoutSeconds, options) {
    this.apply(
      await this.client.renewTimeoutInternal(this.id, timeoutSeconds, options)
    );
  }
  /**
   * Forcibly removes the sandbox, even if it is running. An already absent sandbox counts as success.
   */
  async delete(options) {
    await (await this.beginDelete(options)).wait(options);
  }
  /**
   * Prevents `close()` and `await using` from deleting this sandbox.
   */
  detach() {
    this.ownership.owned = false;
    return this;
  }
  /**
   * Deletes the sandbox if this handle came from `create()`, was not detached,
   * and has not already been deleted. Idempotent.
   */
  async close(options) {
    if (!this.ownership.owned || this.ownership.deleted) {
      return;
    }
    await this.delete(options);
  }
  async [Symbol.asyncDispose]() {
    await this.close();
  }
};
var SandboxesClient = class {
  /** @internal */
  constructor(transport, features, pollIntervalMs, kits = new KitsClient(transport, features), secrets = new SecretsClient(
    transport,
    features
  ), concurrencyChecks = false) {
    this.transport = transport;
    this.features = features;
    this.pollIntervalMs = pollIntervalMs;
    this.kits = kits;
    this.secrets = secrets;
    this.concurrencyChecks = concurrencyChecks;
  }
  transport;
  features;
  pollIntervalMs;
  kits;
  secrets;
  concurrencyChecks;
  /**
   * Waits for creation to finish and returns a handle that deletes the sandbox on disposal.
   * If creation was accepted but waiting fails, the SDK attempts to delete the sandbox.
   */
  async create(options) {
    const operation = await this.beginCreate(options);
    try {
      return await operation.wait(options);
    } catch (error) {
      if (operation.state.status !== "failed") {
        await this.cleanupFailedCreate(operation.resourceId);
      }
      throw error;
    }
  }
  /**
   * Resolves the account's default secrets into explicit bindings, so retries of one create under one
   * idempotency key send the same request. Options that bind a credential or opt out come back unchanged.
   */
  async bindDefaultSecrets(spec, options) {
    return bindDefaultSecrets(
      this.secrets,
      this.kits,
      this.features,
      snapshotOptions(spec),
      options?.signal
    );
  }
  /**
   * Submits creation without polling. If `wait()` observes a failed operation, the SDK attempts deletion.
   * Canceling a wait leaves the operation resumable. Use `resourceId` to clean up if you abandon it.
   */
  async beginCreate(options = {}) {
    const snapshot = snapshotOptions(options);
    const { signal } = snapshot;
    const resources = createResources(snapshot);
    checkCredentials(snapshot.credentials ?? []);
    await this.features.assertSupported(
      "sandbox.create",
      createInputs(snapshot),
      signal
    );
    if (snapshot.credentials?.some((item) => item.secret))
      await this.features.assertSecretTypeSupported("token", signal);
    const idempotencyKey = resolveIdempotencyKey(snapshot.idempotencyKey);
    const volumes = snapshot.volumes ?? [];
    const { credentials = [] } = await bindDefaultSecrets(
      this.secrets,
      this.kits,
      this.features,
      snapshot,
      signal
    );
    const secretValues = credentials.flatMap(
      ({ secret }) => secret ? [inlineTokenValue(secret)] : []
    );
    const kits = normalizeKitList(snapshot.kits);
    const body = {
      display_name: snapshot.displayName || void 0,
      kits,
      environment: snapshot.environment && Object.keys(snapshot.environment).length ? snapshot.environment : void 0,
      labels: snapshot.labels,
      resources,
      policy_ids: snapshot.policyIds?.length ? snapshot.policyIds : void 0,
      platform: snapshot.platform?.os || snapshot.platform?.architecture ? {
        os: snapshot.platform.os,
        architecture: snapshot.platform.architecture
      } : void 0,
      timeout_seconds: snapshot.timeoutSeconds && snapshot.timeoutSeconds > 0 ? wholeSeconds(snapshot.timeoutSeconds) : void 0,
      on_timeout: snapshot.onTimeout,
      storage: snapshot.storageMounts?.length ? snapshot.storageMounts.map(({ role, hostPath, readOnly }) => ({
        role,
        source: { type: "host_path", host_path: hostPath },
        read_only: readOnly
      })) : void 0
    };
    if (credentials.length || volumes.length) {
      body.bindings = {};
      if (credentials.length)
        body.bindings.credentials = credentials.map(
          ({ service, secret, secretId }) => ({
            service,
            secret: secret && inlineSecretBody(secret),
            secret_id: secretId
          })
        );
      if (volumes.length)
        body.bindings.volumes = volumes.map(({ path, volumeId }) => ({
          path,
          volume_id: volumeId
        }));
    }
    const { data, error, response } = await this.transport.request(
      (client2) => createSandbox({
        client: client2,
        headers: { "Idempotency-Key": idempotencyKey },
        body,
        signal
      })
    );
    if (error !== void 0 || !data)
      throw toSandboxApiError(response, error, idempotencyKey, secretValues);
    const ownership = {
      owned: true,
      deleted: false,
      requestedKits: kits ?? []
    };
    const read = async (waitOptions) => this.handle(await this.readInfo(data.id, waitOptions), ownership);
    if (response.status === 202) {
      try {
        return this.pendingOperation(
          "sandbox-create",
          data.id,
          response,
          read,
          () => this.cleanupFailedCreate(data.id),
          secretValues
        );
      } catch (error2) {
        await this.cleanupFailedCreate(data.id);
        throw error2;
      }
    }
    return new Operation(
      data.id,
      sandboxOperation("sandbox-create", data.id),
      read,
      void 0,
      secretValues
    );
  }
  async cleanupFailedCreate(id) {
    try {
      await this.beginDeleteInternal(id, void 0, void 0, {
        signal: AbortSignal.timeout(3e4)
      });
    } catch {
    }
  }
  /** Looks up an ID only. Use {@link getByDisplayName} for a sandbox name. */
  async get(id, options) {
    return this.handle(await this.readInfo(id, options), {
      owned: false,
      deleted: false
    });
  }
  /**
   * Looks up an exact display name without trying it as an ID. Throws a {@link SandboxError}
   * matching `isNotFound` when no sandbox has it, and {@link DisplayNameNotUniqueError} when several do.
   */
  async getByDisplayName(displayName, options) {
    if (!displayName) throw new SandboxError("Sandbox name must not be empty");
    const ids = /* @__PURE__ */ new Set();
    for await (const sandbox of this.list({
      displayName,
      signal: options?.signal
    })) {
      if (sandbox.displayName === displayName) ids.add(sandbox.id);
    }
    if (ids.size > 1)
      throw new DisplayNameNotUniqueError(displayName, [...ids]);
    const [id] = ids;
    if (id === void 0)
      throw new SandboxError(
        `No sandbox has the display name "${displayName}"`,
        {
          code: "not_found"
        }
      );
    return this.get(id, options);
  }
  /**
   * Pass `nextPageCursor` as `pageCursor` with the same filters and ordering.
   * Listed handles contain partial metadata; call `refresh()` for full details.
   */
  async listPage(options, pageCursor) {
    const filter = buildFilterString(options);
    await this.features.requireAction("sandbox.list", options?.signal);
    const { data } = await this.transport.json(
      (client2) => listSandboxes({
        client: client2,
        query: {
          limit: options?.limit && options.limit > 0 ? options.limit : void 0,
          page_cursor: pageCursor || void 0,
          filter: filter || void 0,
          order_by: options?.orderBy
        },
        signal: options?.signal
      })
    );
    return {
      items: data.sandboxes.map(
        (s) => this.handle(mapSandboxSummary(s), {
          owned: false,
          deleted: false
        })
      ),
      nextPageCursor: data.next_page_cursor,
      totalCount: data.total_count
    };
  }
  /**
   * Fetches pages on demand. Listed handles do not delete the sandbox on disposal.
   */
  list(options) {
    const snapshot = { ...options };
    return pages((pageCursor) => this.listPage(snapshot, pageCursor));
  }
  /**
   * Forcibly removes a sandbox by ID and waits for deletion. An already absent sandbox counts as success.
   */
  async delete(id, options) {
    await (await this.beginDelete(id, options)).wait(options);
  }
  /** Submits forced deletion by ID without polling or a revision check. */
  async beginDelete(id, options) {
    if (!id) throw new SandboxError("Deleting a sandbox needs a sandbox ID");
    return this.beginDeleteInternal(id, void 0, void 0, options);
  }
  /** @internal */
  async readInfo(sandboxId, options) {
    await this.features.requireAction("sandbox.get", options?.signal);
    const { data, response } = await this.transport.json(
      (client2) => getSandbox({
        client: client2,
        path: { sandbox_id: sandboxId },
        signal: options?.signal
      })
    );
    return mapSandbox(data, response);
  }
  /** @internal */
  async beginTransition(action, handle, apply, options) {
    const idempotencyKey = resolveIdempotencyKey(options?.idempotencyKey);
    const { id: sandboxId, etag } = handle.info();
    const ifMatch = this.precondition(etag);
    await this.features.requireAction(`sandbox.${action}`, options?.signal);
    const { data, response } = await this.transport.json(
      (client2) => (action === "start" ? startSandbox : stopSandbox)({
        client: client2,
        path: { sandbox_id: sandboxId },
        headers: {
          "Idempotency-Key": idempotencyKey,
          ...ifMatch ? { "If-Match": ifMatch } : {}
        },
        body: {},
        signal: options?.signal
      }),
      idempotencyKey
    );
    const kind = `sandbox-${action}`;
    if (response.status === 202) {
      return this.pendingOperation(kind, sandboxId, response, async (wait) => {
        await handle.refresh(wait);
        return handle;
      });
    }
    const sandbox = apply(mapSandbox(data, response));
    return new Operation(
      sandboxId,
      sandboxOperation(kind, sandboxId),
      () => sandbox
    );
  }
  /** @internal */
  async beginDeleteInternal(sandboxId, ifMatch, ownership, options) {
    const idempotencyKey = resolveIdempotencyKey(options?.idempotencyKey);
    const { error, response } = await this.transport.request(
      (client2) => deleteSandbox({
        client: client2,
        path: { sandbox_id: sandboxId },
        query: { force: "true" },
        headers: {
          "Idempotency-Key": idempotencyKey,
          ...ifMatch ? { "If-Match": ifMatch } : {}
        },
        signal: options?.signal
      })
    );
    const complete = () => {
      if (ownership) ownership.deleted = true;
    };
    if (response.status === 202)
      return this.pendingOperation(
        "sandbox-delete",
        sandboxId,
        response,
        complete
      );
    if (error !== void 0 || !response.ok) {
      const failure = toSandboxApiError(response, error, idempotencyKey);
      if (!failure.isNotFound) throw failure;
    }
    complete();
    return new Operation(
      sandboxId,
      sandboxOperation("sandbox-delete", sandboxId),
      complete
    );
  }
  /** @internal */
  async updateInternal(id, etag, patch, options) {
    const body = { display_name: patch.displayName || void 0 };
    const key = resolveIdempotencyKey(options?.idempotencyKey);
    const ifMatch = this.precondition(etag);
    await this.features.requireAction("sandbox.update", options?.signal);
    const { data, response } = await this.transport.json(
      (client2) => updateSandbox({
        client: client2,
        path: { sandbox_id: id },
        headers: { "Idempotency-Key": key, "If-Match": ifMatch },
        body,
        signal: options?.signal
      }),
      key
    );
    return mapSandbox(data, response);
  }
  /** @internal */
  async renewTimeoutInternal(id, timeoutSeconds, options) {
    await this.features.requireAction("sandbox.renew_timeout", options?.signal);
    const { data, response } = await this.transport.json(
      (client2) => renewSandboxTimeout({
        client: client2,
        path: { sandbox_id: id },
        body: { timeout_seconds: wholeSeconds(timeoutSeconds) },
        signal: options?.signal
      })
    );
    return mapSandbox(data, response);
  }
  /** @internal */
  async installedKitCommands(sandbox, createdFrom, options) {
    return resolveInstalledKitCommands(
      this.kits,
      {
        id: sandbox.id,
        kits: () => sandbox.info().kits ?? [],
        refresh: async (refreshOptions) => {
          await sandbox.refresh(refreshOptions);
          return sandbox.info().kits ?? [];
        }
      },
      createdFrom,
      options
    );
  }
  pendingOperation(kind, id, response, result, onFailure, secretValues) {
    const operationId = extractOperationId(
      response.headers.get("location"),
      this.transport.target.baseUrl
    );
    return new Operation(
      id,
      { ...sandboxOperation(kind, id), id: operationId, status: "running" },
      result,
      {
        transport: this.transport,
        features: this.features,
        onFailure,
        pollIntervalMs: this.pollIntervalMs
      },
      secretValues
    );
  }
  handle(snapshot, ownership) {
    return new Sandbox(
      this,
      this.transport,
      snapshot,
      ownership,
      this.pollIntervalMs,
      this.features
    );
  }
  /** @internal The If-Match header for a handle mutation, when concurrency checks are on. */
  precondition(etag) {
    const revision = handleRevision(etag, this.concurrencyChecks);
    return revision === void 0 ? void 0 : formatIfMatch(revision);
  }
};
var DEFAULT_POLL_INTERVAL_MS = 1e3;
var Client = class _Client {
  /** Manage sandboxes (create, list, get, start, stop, delete, exec, processes, ports). */
  sandboxes;
  /** Preview kit composition and launch commands. */
  kits;
  /** Deliberately create, select and delete persistent managed storage. */
  volumes;
  /** Manage network policies and read the policy log of the account. A policy is attached to a sandbox when it is created, through `policyIds`. */
  policies;
  /** Manage stored credentials and their domain approvals. */
  secrets;
  /** Query deployment capabilities (`/v0/features`). */
  features;
  constructor(transport, options) {
    if ((options?.featuresMaxAgeMs ?? 0) < 0 || (options?.pollIntervalMs ?? 0) < 0)
      throw new SandboxError(
        "featuresMaxAgeMs and pollIntervalMs need non-negative values"
      );
    this.features = new FeaturesClient(transport, options?.featuresMaxAgeMs);
    this.kits = new KitsClient(transport, this.features);
    this.volumes = new VolumesClient(
      transport,
      this.features,
      options?.concurrencyChecks
    );
    this.policies = new PoliciesClient(
      transport,
      this.features,
      options?.concurrencyChecks
    );
    this.secrets = new SecretsClient(
      transport,
      this.features,
      options?.concurrencyChecks,
      transport.target.mode === "local"
    );
    this.sandboxes = new SandboxesClient(
      transport,
      this.features,
      options?.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS,
      this.kits,
      this.secrets,
      options?.concurrencyChecks
    );
  }
  /**
   * Uses the standard daemon socket or named pipe unless overridden. Sends no credentials.
   */
  static local(options) {
    const target = resolveLocalTarget({
      socketPath: options?.socketPath,
      baseUrl: options?.baseUrl
    });
    const transport = new HttpTransport({
      target,
      retryPolicy: options?.retryPolicy,
      fetch: options?.fetch
    });
    return new _Client(transport, options);
  }
  /**
   * Defaults to the production API. Provide exactly one authentication method.
   * Credentials are used on the first request, not during construction.
   */
  static cloud(options) {
    const target = resolveCloudTarget({
      baseUrl: options?.apiBaseUrl,
      hubLoginUrl: options?.hubLoginUrl,
      allowInsecureHttp: options?.allowInsecureHttp
    });
    const source = resolveCloudAuth(options, target.hubLoginUrl);
    const tokenCache = new TokenCache(source);
    const transport = new HttpTransport({
      target,
      tokenCache,
      retryPolicy: options?.retryPolicy,
      fetch: options?.fetch
    });
    return new _Client(transport, options);
  }
};
function resolveCloudAuth(options, hubLoginUrl) {
  const hasToken = options?.token !== void 0;
  const hasPat = options?.username !== void 0 || options?.pat !== void 0;
  const hasSource = options?.tokenSource !== void 0;
  const count = Number(hasToken) + Number(hasPat) + Number(hasSource);
  if (count > 1) {
    throw new SandboxError(
      "Specify only one cloud authentication method: `token`, `username`+`pat`, or `tokenSource`"
    );
  }
  if (options?.tokenSource) {
    return options.tokenSource;
  }
  if (options?.token !== void 0) {
    return staticToken(options.token);
  }
  if (hasPat) {
    if (!options?.username) {
      throw new SandboxError("`pat` requires `username`");
    }
    if (!options?.pat) {
      throw new SandboxError("`username` requires `pat`");
    }
    return patToken(options.username, options.pat, hubLoginUrl, options.fetch);
  }
  throw new SandboxError(
    "Cloud authentication requires `token`, `username` + `pat`, or `tokenSource`"
  );
}

// src/errors.ts
var SandboxAuthError = class extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "SandboxAuthError";
  }
};
function errorMessage(cause) {
  if (!(cause instanceof SandboxApiError)) {
    return cause instanceof Error ? cause.message : String(cause);
  }
  const idempotencyKey = cause.idempotencyKey ? `
Idempotency-Key: ${cause.idempotencyKey}` : "";
  const info = cause.info ? `
${cause.info}` : "";
  const details = cause.details ? `
${JSON.stringify(cause.details)}` : "";
  return `${cause.message}${idempotencyKey}${info}${details}`;
}

// src/async.ts
function timeoutSignal(signal, timeoutMs = 3e4) {
  const timeout = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}
async function pollUntil({
  read,
  attempts,
  intervalMs,
  signal,
  timeoutMessage
}) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const result = await read();
      if (result !== void 0) {
        return result;
      }
    } catch (cause) {
      signal.throwIfAborted();
      if (cause instanceof SandboxAuthError) {
        throw cause;
      }
    }
    await sleep(intervalMs, void 0, { signal });
  }
  throw new Error(timeoutMessage);
}

// src/oauth.ts
var FALLBACK_LIFETIME_SECONDS = 3e3;
function tokenExpiry(token, expiresInSeconds) {
  if (expiresInSeconds !== void 0 && Number.isFinite(expiresInSeconds) && expiresInSeconds > 0) {
    return new Date(Date.now() + expiresInSeconds * 1e3);
  }
  const payload = token.split(".")[1];
  if (payload) {
    try {
      const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
      if (typeof claims.exp === "number" && Number.isFinite(claims.exp)) {
        return new Date(claims.exp * 1e3);
      }
    } catch {
      return new Date(Date.now() + FALLBACK_LIFETIME_SECONDS * 1e3);
    }
  }
  return new Date(Date.now() + FALLBACK_LIFETIME_SECONDS * 1e3);
}

// src/auth.ts
var DOCKER_TOKEN_URL = "https://hub.docker.com/v2/auth/token";
async function exchangeDockerToken(credentials, signal) {
  const response = await fetch(DOCKER_TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ identifier: credentials.username, secret: credentials.pat }),
    signal: timeoutSignal(signal)
  });
  if (!response.ok) {
    throw new Error(`Docker token exchange failed: HTTP ${response.status}`);
  }
  const data = await response.json();
  return {
    value: data.access_token,
    expiry: tokenExpiry(data.access_token, data.expires_in)
  };
}
var DockerPatTokenSource = class {
  constructor(credentials, onLoginRequired) {
    this.credentials = credentials;
    this.onLoginRequired = onLoginRequired;
  }
  credentials;
  onLoginRequired;
  async getToken(signal) {
    const credentials = await this.credentials();
    if (!credentials) {
      const reason = "Configure the Docker username and PAT in the panel";
      this.onLoginRequired(reason);
      throw new SandboxAuthError(reason);
    }
    try {
      return await exchangeDockerToken(credentials, signal);
    } catch (cause) {
      signal?.throwIfAborted();
      const reason = "Docker PAT login failed; update the saved login";
      this.onLoginRequired(reason);
      throw new SandboxAuthError(reason, { cause });
    }
  }
};

// src/client.ts
import { setTimeout as sleep2 } from "node:timers/promises";
var SbxClient = class {
  client;
  constructor(tokenSource) {
    this.client = Client.cloud({ tokenSource });
  }
  async beginCreate(input, signal) {
    const options = {
      displayName: input.name,
      kits: input.kitRefs,
      timeoutSeconds: input.ttlSeconds ?? 3600,
      onTimeout: "stop"
    };
    try {
      const operation = await this.client.sandboxes.beginCreate({ ...options, signal });
      return this.operationView(operation, (sandbox) => this.sandboxResult(sandbox));
    } catch (cause) {
      throw await this.createFailure(cause, input, signal);
    }
  }
  async list(signal, displayName) {
    const sandboxes = [];
    for await (const sandbox of this.client.sandboxes.list({ signal, displayName })) {
      sandboxes.push(this.sandboxSummary(sandbox));
    }
    return sandboxes;
  }
  async beginStart(id, signal) {
    const sandbox = await this.get(id, signal);
    const operation = await sandbox.beginStart({ signal });
    return this.operationView(operation, (sandbox2) => this.sandboxResult(sandbox2));
  }
  async beginStop(id, signal) {
    const sandbox = await this.get(id, signal);
    const operation = await sandbox.beginStop({ signal });
    return this.operationView(operation, (sandbox2) => this.sandboxResult(sandbox2));
  }
  async beginDelete(id, signal) {
    const operation = await this.client.sandboxes.beginDelete(id, { signal });
    return this.operationView(operation, () => void 0);
  }
  async exec({
    id,
    cmd,
    signal,
    user = "0",
    env
  }) {
    const [file, ...args] = cmd;
    const sandbox = await this.get(id, signal);
    const execSignal = timeoutSignal(signal, 6e4);
    const process2 = await sandbox.command(file, ...args).start({ user, env, signal: execSignal });
    let cursor = "0";
    let stdout = "";
    let stderr = "";
    const stdoutDecoder = new TextDecoder();
    const stderrDecoder = new TextDecoder();
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const output = await process2.readOutput({ resumeFrom: cursor, signal: execSignal });
      stdout += stdoutDecoder.decode(output.stdout(), { stream: true });
      stderr += stderrDecoder.decode(output.stderr(), { stream: true });
      cursor = output.position;
      if (output.exited) {
        stdout += stdoutDecoder.decode();
        stderr += stderrDecoder.decode();
        return { exitCode: output.exited.exitCode, stdout, stderr };
      }
      await sleep2(500, void 0, { signal: execSignal });
    }
    throw new Error("Sandbox command timed out");
  }
  async createFailure(cause, input, signal) {
    const request = [
      `Create name: ${JSON.stringify(input.name)}`,
      `Create kits: ${JSON.stringify(input.kitRefs.map((kit) => kit.ref))}`,
      `Create TTL: ${input.ttlSeconds ?? 3600} seconds; on timeout: stop`
    ].join("\n");
    const message = `${request}
${errorMessage(cause)}`;
    if (!(cause instanceof SandboxApiError) || cause.statusCode !== 409) {
      return new Error(message, { cause });
    }
    try {
      const matches = (await this.list(signal, input.name)).filter(
        (sandbox) => sandbox.displayName === input.name
      );
      const state = matches.length === 0 ? "No existing sandbox has that exact name." : `Existing sandboxes with that exact name: ${matches.map(
        (sandbox) => `${sandbox.id} (${sandbox.status})`
      ).join(", ")}`;
      return new Error(`${message}
${state}`, { cause });
    } catch (readCause) {
      return new Error(`${message}
State read failed: ${errorMessage(readCause)}`, { cause });
    }
  }
  sandboxSummary(sandbox) {
    const info = sandbox.info();
    return { id: info.id, displayName: info.displayName, status: info.status };
  }
  sandboxResult(sandbox) {
    sandbox.detach();
    return this.sandboxSummary(sandbox);
  }
  operationView(operation, map) {
    return {
      id: operation.resourceId,
      async wait(signal) {
        const value = await operation.wait({ signal });
        return map(value);
      }
    };
  }
  get(id, signal) {
    return this.client.sandboxes.get(id, { signal });
  }
};

// src/pairing.ts
var TAILSCALE_SOCKET = "/var/run/tailscale/tailscaled.sock";
var ORCA_IDE = "/home/agent/.local/bin/orca-ide";
var SERVE_PORT = 6768;
var ADDRESS_PATTERN = /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?:\d{2,5}$/;
var PAIRING_URL_PATTERN = /orca:\/\/pair\?code=[A-Za-z0-9_-]+/;
async function mintPairingLink(client2, id, signal) {
  const status = await client2.exec({
    id,
    cmd: ["tailscale", `--socket=${TAILSCALE_SOCKET}`, "status", "--json"],
    signal
  });
  if (status.exitCode !== 0) {
    throw new Error("Tailscale is not running in this sandbox");
  }
  const dnsName = readDnsName(status.stdout);
  if (!dnsName) {
    throw new Error("The sandbox has no Tailscale name yet");
  }
  const address = `${dnsName}:${SERVE_PORT}`;
  if (!ADDRESS_PATTERN.test(address)) {
    throw new Error(`Unexpected Tailscale name: ${dnsName}`);
  }
  const result = await client2.exec({
    id,
    cmd: ["sh", "-c", `HOME=/home/agent ${ORCA_IDE} pair --address ${address} --json`],
    user: "agent",
    signal
  });
  const pairingUrl = extractPairingUrl(result.stdout);
  if (result.exitCode !== 0 || !pairingUrl) {
    const detail = `${result.stderr}${result.stdout}`.replace(PAIRING_URL_PATTERN, "<redacted>").trim().slice(0, 300);
    throw new Error(`Pairing failed (exit ${result.exitCode})${detail ? `: ${detail}` : ""}`);
  }
  return pairingUrl;
}
function readDnsName(stdout) {
  try {
    const status = JSON.parse(stdout);
    const name = status.Self?.DNSName?.replace(/\.$/, "");
    return name ? name : void 0;
  } catch {
    return void 0;
  }
}
function extractPairingUrl(stdout) {
  try {
    const parsed = JSON.parse(stdout);
    const url = parsed.result?.pairingUrl ?? parsed.pairingUrl;
    if (typeof url === "string" && url.startsWith("orca://pair")) {
      return url;
    }
  } catch {
  }
  return PAIRING_URL_PATTERN.exec(stdout)?.[0] ?? null;
}

// src/sandboxes.ts
var SandboxController = class {
  constructor(options) {
    this.options = options;
  }
  options;
  async refresh(signal) {
    const sandboxes = await this.options.docker.list(signal);
    await this.options.events.onUpdated(sandboxes);
  }
  async create(input, signal) {
    const name = input.name.trim();
    const operation = await this.options.docker.beginCreate({
      ...input,
      name,
      kitRefs: input.kitRefs.map((kit) => ({ ...kit, ref: kit.ref.trim() }))
    }, signal);
    const id = operation.id;
    this.emit({ sandboxId: id, kind: "create", phase: "waiting", message: `Creating ${name}\u2026` });
    this.inBackground(id, "create", async (backgroundSignal) => {
      await operation.wait(backgroundSignal);
      this.emit({
        sandboxId: id,
        kind: "create",
        phase: "tailscale",
        message: `Configuring Tailscale on ${name}\u2026`
      });
      await this.options.tailscale.configure({
        client: this.options.docker,
        id,
        name,
        signal: backgroundSignal
      });
      await this.refresh(backgroundSignal);
      this.emit({ sandboxId: id, kind: "create", phase: "done" });
    });
    await this.refresh(signal);
  }
  async start(id, signal) {
    const operation = await this.options.docker.beginStart(id, signal);
    this.emit({ sandboxId: id, kind: "start", phase: "waiting", message: "Starting\u2026" });
    this.inBackground(id, "start", async (backgroundSignal) => {
      const sandbox = await operation.wait(backgroundSignal);
      this.emit({ sandboxId: id, kind: "start", phase: "tailscale", message: "Configuring Tailscale\u2026" });
      await this.options.tailscale.configure({
        client: this.options.docker,
        id,
        name: sandbox.displayName ?? id,
        signal: backgroundSignal
      });
      await this.refresh(backgroundSignal);
      this.emit({ sandboxId: id, kind: "start", phase: "done" });
    });
    await this.refresh(signal);
  }
  async stop(id, signal) {
    const operation = await this.options.docker.beginStop(id, signal);
    this.emit({ sandboxId: id, kind: "stop", phase: "waiting", message: "Stopping\u2026" });
    this.inBackground(id, "stop", async (backgroundSignal) => {
      await operation.wait(backgroundSignal);
      await this.refresh(backgroundSignal);
      this.emit({ sandboxId: id, kind: "stop", phase: "done" });
    });
    await this.refresh(signal);
  }
  async remove(id, signal) {
    const operation = await this.options.docker.beginDelete(id, signal);
    this.emit({ sandboxId: id, kind: "remove", phase: "waiting", message: "Deleting\u2026" });
    this.inBackground(id, "remove", async (backgroundSignal) => {
      await operation.wait(backgroundSignal);
      await this.refresh(backgroundSignal);
      this.emit({ sandboxId: id, kind: "remove", phase: "done" });
    });
    await this.refresh(signal);
  }
  async pair(id, signal) {
    return mintPairingLink(this.options.docker, id, signal);
  }
  emit(event) {
    this.options.events.onOperation(event);
  }
  inBackground(sandboxId, kind, work) {
    void work(AbortSignal.timeout(10 * 60 * 1e3)).catch((cause) => {
      this.emit({ sandboxId, kind, phase: "error", message: errorMessage(cause) });
      this.options.events.onError(sandboxId, cause);
    });
  }
};

// src/tags.ts
var DEFAULT_TAILSCALE_TAG = "tag:ai-sandbox";
function normalizeTag(value) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) {
    return DEFAULT_TAILSCALE_TAG;
  }
  return trimmed.startsWith("tag:") ? trimmed : `tag:${trimmed}`;
}

// src/tailscale-api.ts
var TAILSCALE_API = "https://api.tailscale.com/api/v2";
var TailscaleApi = class {
  cached;
  async mintAuthKey({
    credentials,
    name,
    signal
  }) {
    const data = await this.post({
      credentials,
      path: `/tailnet/${encodeURIComponent(credentials.tailnet || "-")}/keys`,
      body: {
        capabilities: {
          devices: {
            create: {
              reusable: false,
              ephemeral: true,
              preauthorized: true,
              tags: [normalizeTag(credentials.tag)]
            }
          }
        },
        expirySeconds: 3600,
        description: `sbx-orca ${name}`
      },
      signal
    });
    return data.key;
  }
  async token(credentials, signal) {
    if (this.cached && this.cached.expiresAt.getTime() > Date.now() + 6e4) {
      return this.cached.value;
    }
    this.cached = await this.requestToken(credentials, signal);
    return this.cached.value;
  }
  async post({
    credentials,
    path,
    body,
    signal
  }) {
    const send2 = async () => fetch(`${TAILSCALE_API}${path}`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${await this.token(credentials, signal)}`,
        "content-type": "application/json"
      },
      body: JSON.stringify(body),
      signal: timeoutSignal(signal)
    });
    let response = await send2();
    if (response.status === 401) {
      this.cached = void 0;
      response = await send2();
    }
    if (!response.ok) {
      const detail = (await response.text()).trim().slice(0, 300);
      throw new Error(`Tailscale API request failed: HTTP ${response.status}${detail ? `: ${detail}` : ""}`);
    }
    return response.json();
  }
  async requestToken(credentials, signal) {
    const response = await fetch(`${TAILSCALE_API}/oauth/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: credentials.clientId,
        client_secret: credentials.clientSecret
      }),
      signal: timeoutSignal(signal)
    });
    if (!response.ok) {
      const detail = (await response.text()).trim().slice(0, 300);
      throw new Error(`Tailscale token exchange failed: HTTP ${response.status}${detail ? `: ${detail}` : ""}`);
    }
    const data = await response.json();
    return {
      value: data.access_token,
      expiresAt: tokenExpiry(data.access_token, data.expires_in)
    };
  }
};

// src/names.ts
function sanitizeHostname(name) {
  const hostname = name.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/^-+/, "").slice(0, 20).replace(/-+$/, "");
  return hostname || "sandbox";
}

// src/tailscale.ts
var TAILSCALE_SOCKET2 = "/var/run/tailscale/tailscaled.sock";
var TailscaleService = class {
  constructor(options) {
    this.options = options;
  }
  options;
  async configure({
    client: client2,
    id,
    name,
    signal
  }) {
    const installed = await client2.exec({
      id,
      cmd: ["sh", "-c", "command -v tailscale >/dev/null 2>&1"],
      signal
    });
    if (installed.exitCode !== 0) {
      return;
    }
    const status = await this.waitForStatus({ client: client2, id, signal });
    if (status.BackendState === "Running") {
      this.options.events.onConnected(id);
      return;
    }
    const credentials = await this.options.credentials();
    if (!credentials) {
      throw new Error("Tailscale OAuth is not configured; save the OAuth client in Settings");
    }
    await this.join({ client: client2, id, name, credentials, signal });
  }
  async join({
    client: client2,
    id,
    name,
    credentials,
    signal
  }) {
    const authKey = await this.options.api.mintAuthKey({ credentials, name, signal });
    const result = await client2.exec({
      id,
      cmd: [...this.createUpArgs(name), `--auth-key=${authKey}`],
      signal
    });
    if (result.exitCode !== 0) {
      const detail = `${result.stderr}${result.stdout}`.replaceAll(authKey, "<redacted>").trim();
      throw new Error(`Tailscale automatic login failed (exit ${result.exitCode})${detail ? `: ${detail}` : ""}`);
    }
    this.options.events.onConnected(id);
  }
  createUpArgs(name) {
    return [
      "tailscale",
      `--socket=${TAILSCALE_SOCKET2}`,
      "up",
      `--hostname=${sanitizeHostname(name)}`,
      "--accept-dns=false",
      "--netfilter-mode=off"
    ];
  }
  waitForStatus({ client: client2, id, signal }) {
    return pollUntil({
      attempts: 60,
      intervalMs: 5e3,
      signal,
      timeoutMessage: "Tailscale did not become ready in the sandbox",
      read: async () => {
        const result = await client2.exec({
          id,
          cmd: ["tailscale", `--socket=${TAILSCALE_SOCKET2}`, "status", "--json"],
          signal
        });
        if (result.exitCode !== 0) {
          return void 0;
        }
        const status = JSON.parse(result.stdout);
        return status.BackendState === "NeedsLogin" || status.BackendState === "Running" ? status : void 0;
      }
    });
  }
};

// adapters/orca/worker/auth-store.ts
var AUTH_CONFIG_KEY = "authConfig";
var DOCKER_PAT_KEY = "dockerPat";
var TAILSCALE_SECRET_KEY = "tailscaleClientSecret";
var OrcaAuthStore = class {
  constructor(orca) {
    this.orca = orca;
  }
  orca;
  async dockerCredentials() {
    const config = await this.readConfig();
    const pat = await this.orca.secrets.get(DOCKER_PAT_KEY);
    return config.dockerUsername && pat ? { username: config.dockerUsername, pat } : void 0;
  }
  async tailscaleCredentials() {
    const config = await this.readConfig();
    const clientSecret = await this.orca.secrets.get(TAILSCALE_SECRET_KEY);
    return config.tailscaleClientId && clientSecret ? {
      tailnet: config.tailnet,
      clientId: config.tailscaleClientId,
      clientSecret,
      tag: config.tailscaleTag
    } : void 0;
  }
  async status() {
    const config = await this.readConfig();
    const [dockerPat, tailscaleClientSecret, protection] = await Promise.all([
      this.orca.secrets.get(DOCKER_PAT_KEY),
      this.orca.secrets.get(TAILSCALE_SECRET_KEY),
      this.protection()
    ]);
    return {
      ...config,
      dockerConfigured: Boolean(config.dockerUsername && dockerPat),
      tailscaleConfigured: Boolean(config.tailscaleClientId && tailscaleClientSecret),
      protection
    };
  }
  async save(input, signal) {
    if (await this.protection() !== "os-keyring") {
      throw new Error("Orca's OS keyring is unavailable; unlock it before saving credentials");
    }
    const previous = await this.readConfig();
    const config = {
      dockerUsername: input.dockerUsername.trim() || previous.dockerUsername,
      tailnet: this.normalizeTailnet(input.tailnet),
      tailscaleClientId: input.tailscaleClientId.trim() || previous.tailscaleClientId,
      tailscaleTag: normalizeTag(input.tailscaleTag)
    };
    const pat = input.dockerPat.trim() || await this.orca.secrets.get(DOCKER_PAT_KEY);
    const clientSecret = input.tailscaleClientSecret.trim() || await this.orca.secrets.get(TAILSCALE_SECRET_KEY);
    if (!config.dockerUsername || !pat) {
      throw new Error("Docker username and PAT are required");
    }
    if (!config.tailscaleClientId || !clientSecret) {
      throw new Error("Tailscale OAuth client ID and secret are required");
    }
    try {
      await exchangeDockerToken({ username: config.dockerUsername, pat }, signal);
    } catch (cause) {
      signal.throwIfAborted();
      throw new Error("Docker PAT login failed; check the username, PAT, and its scopes", { cause });
    }
    await this.orca.secrets.set(DOCKER_PAT_KEY, pat);
    await this.orca.secrets.set(TAILSCALE_SECRET_KEY, clientSecret);
    await this.orca.storage.set(AUTH_CONFIG_KEY, config);
    return this.status();
  }
  async clear() {
    await Promise.all([
      this.orca.secrets.delete(DOCKER_PAT_KEY),
      this.orca.secrets.delete(TAILSCALE_SECRET_KEY),
      this.orca.storage.delete(AUTH_CONFIG_KEY)
    ]);
    return this.status();
  }
  normalizeTailnet(value) {
    return value?.trim() ?? "";
  }
  async readConfig() {
    const record = await this.orca.storage.get(AUTH_CONFIG_KEY);
    return {
      dockerUsername: record?.dockerUsername ?? "",
      tailnet: this.normalizeTailnet(record?.tailnet),
      tailscaleClientId: record?.tailscaleClientId ?? "",
      tailscaleTag: normalizeTag(record?.tailscaleTag)
    };
  }
  async protection() {
    if (!this.orca.host.has("secrets.protection")) {
      return "unavailable";
    }
    try {
      return (await this.orca.host.call("secrets.protection")).status;
    } catch {
      return "unavailable";
    }
  }
};

// adapters/orca/worker/main.ts
async function respond(work) {
  try {
    return await work();
  } catch (cause) {
    throw new Error(errorMessage(cause), { cause });
  }
}
async function activate(orca) {
  const auth = new OrcaAuthStore(orca);
  function createController() {
    const docker = new SbxClient(new DockerPatTokenSource(
      () => auth.dockerCredentials(),
      (reason) => orca.panels.post("sbx.dockerLoginRequired", { reason })
    ));
    const tailscale = new TailscaleService({
      api: new TailscaleApi(),
      credentials: () => auth.tailscaleCredentials(),
      events: {
        onConnected: (sandboxId) => orca.panels.post("sbx.tailscaleConnected", { sandboxId })
      }
    });
    return new SandboxController({
      docker,
      tailscale,
      events: {
        onUpdated: async (sandboxes) => {
          await orca.storage.set("sandboxes", sandboxes);
          orca.panels.post("sbx.updated", { sandboxes });
        },
        onError: (sandboxId, cause) => {
          if (cause instanceof SandboxAuthError) {
            return;
          }
          orca.panels.post("sbx.operationError", {
            sandboxId,
            message: errorMessage(cause)
          });
        },
        onOperation: (event) => orca.panels.post("sbx.operation", event)
      }
    });
  }
  let controller = createController();
  orca.panels.handle("sbx.auth.status", () => auth.status());
  orca.panels.handle("sbx.auth.configure", async (input, { signal }) => {
    const status = await auth.save(input, signal);
    controller = createController();
    return status;
  });
  orca.panels.handle("sbx.auth.clear", async () => {
    const status = await auth.clear();
    controller = createController();
    return status;
  });
  orca.panels.handle("sbx.refresh", (_input, { signal }) => respond(async () => {
    await controller.refresh(signal);
    return { ok: true };
  }));
  orca.panels.handle("sbx.create", ({ name, kitRefs, ttlSeconds }, { signal }) => respond(async () => {
    await controller.create({
      name,
      kitRefs: kitRefs.map((ref) => ({ ref })),
      ttlSeconds
    }, signal);
    return { ok: true };
  }));
  orca.panels.handle("sbx.start", ({ id }, { signal }) => respond(async () => {
    await controller.start(id, signal);
    return { ok: true };
  }));
  orca.panels.handle("sbx.stop", ({ id }, { signal }) => respond(async () => {
    await controller.stop(id, signal);
    return { ok: true };
  }));
  orca.panels.handle("sbx.remove", ({ id }, { signal }) => respond(async () => {
    await controller.remove(id, signal);
    return { ok: true };
  }));
  orca.panels.handle("sbx.pair", ({ id }, { signal }) => respond(async () => {
    const pairingUrl = await controller.pair(id, signal);
    return { pairingUrl };
  }));
}
export {
  activate as default
};
