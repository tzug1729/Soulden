import type { Sample } from './session';
interface Channel extends EventTarget {
  value: DataView;
  startNotifications(): Promise<unknown>;
}
interface Peripheral extends EventTarget {
  gatt: {
    connected: boolean;
    connect(): Promise<{
      getPrimaryService(
        uuid: string,
      ): Promise<{ getCharacteristic(uuid: string): Promise<Channel> }>;
    }>;
    disconnect(): void;
  };
}
interface Bluetooth {
  requestDevice(options: {
    filters: { name: string }[];
    optionalServices: string[];
  }): Promise<Peripheral>;
}
export const bluetooth = (navigator as Navigator & { bluetooth?: Bluetooth }).bluetooth;
export const Device = (() => {
  const service = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
  const characteristic = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';
  const decoder = new TextDecoder();
  function receive(event: Event) {
    const value = decoder.decode((event.target as Channel).value).trim();
    if (!/^\d{1,4},\d{1,4}$/.test(value)) return null;
    const [max, min] = value.split(',').map(Number);
    return max <= 4095 && min <= max ? { max, min } : null;
  }
  async function open(sample: (value: Sample | null) => void, lost: () => void) {
    const device = await bluetooth!.requestDevice({
      filters: [{ name: 'Soulden' }],
      optionalServices: [service],
    });
    let channel: Channel | undefined,
      closed = false;
    const notify = (e: Event) => {
      if (!closed) sample(receive(e));
    };
    function close() {
      if (closed) return;
      closed = true;
      device.removeEventListener('gattserverdisconnected', disconnected);
      channel?.removeEventListener('characteristicvaluechanged', notify);
      if (device.gatt.connected) device.gatt.disconnect();
    }
    function disconnected() {
      close();
      lost();
    }
    device.addEventListener('gattserverdisconnected', disconnected);
    try {
      const server = await device.gatt.connect();
      const svc = await server.getPrimaryService(service);
      channel = await svc.getCharacteristic(characteristic);
      channel.addEventListener('characteristicvaluechanged', notify);
      await channel.startNotifications();
      if (closed) throw Error('接続が切れました');
      return close;
    } catch (error) {
      close();
      throw error;
    }
  }
  return { open };
})();
