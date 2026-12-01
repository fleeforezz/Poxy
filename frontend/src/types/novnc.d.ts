declare module '@novnc/novnc' {
  export interface RfbOptions {
    credentials?: {
      username?: string;
      password?: string;
      target?: string;
    };
    wsProtocols?: string[];
  }

  export default class RFB {
    constructor(target: HTMLElement, url: string, options?: RfbOptions);
    scaleViewport: boolean;
    resizeSession: boolean;
    viewOnly: boolean;
    sendCtrlAltDel(): void;
    disconnect(): void;
    addEventListener(type: string, listener: (event: CustomEvent) => void): void;
  }
}
