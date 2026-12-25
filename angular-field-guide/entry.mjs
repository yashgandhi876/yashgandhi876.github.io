/* ng.js is made from this file: Angular with its compiler, RxJS and Sucrase in one script. How to: README.md */
import '@angular/compiler';
import * as core from '@angular/core';
import * as interop from '@angular/core/rxjs-interop';
import * as common from '@angular/common';
import { MockLocationStrategy } from '@angular/common/testing';
import * as http from '@angular/common/http';
import * as pb from '@angular/platform-browser';
import * as forms from '@angular/forms';
import * as signalForms from '@angular/forms/signals';
import * as router from '@angular/router';
import * as rxjs from 'rxjs';
import { transform } from 'sucrase';
globalThis.NG = { transform, testing: { MockLocationStrategy }, mods: { '@angular/core': core, '@angular/core/rxjs-interop': interop, '@angular/common': common, '@angular/common/http': http, '@angular/platform-browser': pb, '@angular/forms/signals': signalForms, '@angular/forms': forms, '@angular/router': router, rxjs } };
