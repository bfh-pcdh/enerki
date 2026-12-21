import { vi } from 'vitest';

// jsdom does not implement scrollIntoView (used by useChat / Chat.vue)
Element.prototype.scrollIntoView = vi.fn();

/**
 * ant-plus-next requires WebUSB (navigator.usb), which is only available in
 * Chrome. In the test environment it is mocked with inert objects:
 * a stick is only "available" if the test provides navigator.usb.
 */
vi.mock('ant-plus-next', () => {
  return {
    WebUsbStick: class {
      on = vi.fn();
      open = vi.fn(async () => ({}));
      close = vi.fn();
      constructor() {
        if (!(globalThis as any).navigator?.usb) {
          throw new Error('WebUSB not supported in this environment');
        }
      }
    },
    BicyclePowerSensor: class {
      on = vi.fn();
      attach = vi.fn();
    },
    HeartRateSensor: class {
      on = vi.fn();
      attach = vi.fn();
    }
  };
});