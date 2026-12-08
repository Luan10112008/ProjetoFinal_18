import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';
import { LocalNotifications } from '@capacitor/local-notifications';

export const isNative = Capacitor.isNativePlatform();

export async function preparePhoto(file: Blob): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Use uma imagem JPG, PNG ou WebP.');
  if (file.size > 10 * 1024 * 1024) throw new Error('A imagem deve ter no máximo 10 MB.');
  const image = new Image();
  const source = URL.createObjectURL(file);
  try {
    image.src = source;
    await image.decode();
    const scale = Math.min(1, 1400 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Não foi possível processar a fotografia.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    // Re-encoding also removes potentially sensitive EXIF metadata.
    return canvas.toDataURL('image/jpeg', 0.84);
  } finally {
    URL.revokeObjectURL(source);
  }
}

export async function nativePhoto(gallery = false): Promise<string> {
  const image = await Camera.getPhoto({
    source: gallery ? CameraSource.Photos : CameraSource.Camera,
    resultType: CameraResultType.Uri,
    quality: 85,
    width: 1400,
    height: 1400,
    allowEditing: false,
    saveToGallery: false,
    correctOrientation: true,
  });
  if (!image.webPath) throw new Error('A câmera não retornou uma fotografia.');
  const response = await fetch(image.webPath);
  return preparePhoto(await response.blob());
}

export async function captureLocation() {
  if (isNative) {
    const permissions = await Geolocation.requestPermissions({ permissions: ['location'] });
    if (permissions.location !== 'granted' && permissions.coarseLocation !== 'granted')
      throw new Error(
        'Acesso ao GPS negado. Permita a localização nas configurações ou informe as coordenadas.',
      );
  } else if (!window.isSecureContext || !navigator.geolocation) {
    throw new Error(
      'O GPS precisa de HTTPS ou localhost. Você também pode informar as coordenadas.',
    );
  }
  try {
    const { coords } = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    });
    return { latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy };
  } catch (e) {
    const code = e && typeof e === 'object' && 'code' in e ? e.code : 0;
    if (code === 1 || code === 'OS-PLUG-GLOC-0003')
      throw new Error(
        'Acesso à localização negado. Permita o GPS no dispositivo ou informe as coordenadas.',
      );
    throw new Error(
      'Não foi possível obter o GPS. Confira se a localização está ligada, tente novamente ou informe as coordenadas.',
    );
  }
}

export async function requestNotifications(): Promise<boolean> {
  if (isNative) return (await LocalNotifications.requestPermissions()).display === 'granted';
  if (!('Notification' in window) || !window.isSecureContext) return false;
  return (await Notification.requestPermission()) === 'granted';
}

export async function notifySaved(title: string, body: string): Promise<boolean> {
  if (isNative) {
    if ((await LocalNotifications.checkPermissions()).display !== 'granted') return false;
    await LocalNotifications.createChannel({
      id: 'ocorrencias',
      name: 'Minhas ocorrências',
      importance: 3,
    });
    await LocalNotifications.schedule({
      notifications: [
        { id: Math.floor(Date.now() / 1000) % 2147483647, title, body, channelId: 'ocorrencias' },
      ],
    });
    return true;
  }
  if (!('Notification' in window) || Notification.permission !== 'granted') return false;
  try {
    new Notification(title, { body, icon: '/favicon.svg' });
    return true;
  } catch {
    return false;
  }
}
