/* nd.js is made from this file: the real Express, Node's stream, events and buffer code, and small stand-ins for the rest. How to: README.md */
import * as loop from './loop.js'; import events, { EventEmitter } from 'events'; import * as buffer from 'buffer'; import path from 'path-browserify'; import stream from 'readable-stream'; import qs from 'querystring-es3';
import fs from './fs.js'; import http, { send, servers, findServer } from './http.js'; import crypto from './crypto.js'; import util, { same } from './util.js'; import express from 'express';
const { Buffer } = buffer, str = Buffer.prototype.toString, from = Buffer.from, url64 = s => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); /* base64url is missing in the package */
Buffer.prototype.toString = function (e, ...a) { return e === 'base64url' ? url64(str.call(this, 'base64')) : str.call(this, e, ...a); }; Buffer.from = (v, e, ...a) => e === 'base64url' ? from(v.replace(/-/g, '+').replace(/_/g, '/'), 'base64') : from(v, e, ...a);
globalThis.ND = { loop, events, EventEmitter, buffer, path, stream, qs, fs, http, send, servers, findServer, crypto, util, same, express };
