/* rc.js is made from this file: React, Redux, the router, the testing tools and Sucrase in one script. How to: README.md */
import * as react from 'react';
import * as dom from 'react-dom';
import * as client from 'react-dom/client';
import { renderToString } from 'react-dom/server.browser';
import * as redux from 'react-redux';
import * as rtk from '@reduxjs/toolkit';
import * as query from '@reduxjs/toolkit/query/react';
import * as router from 'react-router';
import { render, screen, within, waitFor, cleanup, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { transform } from 'sucrase';
globalThis.RC = { transform, cleanup, mods: { react, 'react-dom': dom, 'react-dom/client': client, 'react-dom/server': { renderToString }, 'react-redux': redux, '@reduxjs/toolkit': rtk, '@reduxjs/toolkit/query/react': query, 'react-router': { ...router, BrowserRouter: router.MemoryRouter, createBrowserRouter: router.createMemoryRouter }, '@testing-library/react': { render, screen, within, waitFor, fireEvent }, '@testing-library/user-event': { userEvent } } };
