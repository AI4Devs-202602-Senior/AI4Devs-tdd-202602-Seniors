import '@testing-library/jest-dom';

// Provide a global fetch stub so jest.spyOn(global, 'fetch') works in jsdom.
// Each test that needs fetch will override this with its own mock resolved value.
if (typeof global.fetch === 'undefined') {
  global.fetch = jest.fn();
}
