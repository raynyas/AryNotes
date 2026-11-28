import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Task, AlarmItem, AppSettings } from '../types';

const p = (n: number) => String(n).padStart(2, '0');

export async function initNative() {
  if (!Capacitor.isNativePlatform()) return;
  await LocalNotifications.requestPermissions();
  await LocalNotifications.createChannel({
    id: 'arynotes', name: 'AryNotes', importance: 5, visibility: 1, vibration: true,
  });
  const ex = await LocalNotifications.checkExactNotificationSetting();
  if (ex.exact_alarm !== 'granted') await LocalNotifications.changeExactNotificationSetting();
}

export async function rescheduleAll(tasks: Task[], alarms: AlarmItem[], s: AppSettings) {
  if (!Capacitor.isNativePlatform()) return;
  const pend = await LocalNotifications.getPending();
  if (pend.notifications.length)
    await LocalNotifications.cancel({ notifications: pend.notifications.map((n) => ({ id: n.id })) });

  const id = { v: 1 };
  const list: any[] = [];
  const add = (title: string, body: string, schedule: any) =>
    list.push({ id: id.v++, title, body, channelId: 'arynotes', schedule: { ...schedule, allowWhileIdle: true } });
  const id_ = s.lang === 'id';

  alarms.filter((a) => a.on).forEach((a) =>
    add('⏰ Alarm', `${p(a.h)}:${p(a.m)}:${p(a.s)}`, { on: { hour: a.h, minute: a.m, second: a.s } }));

  tasks.filter((x) => !x.d && x.e > Date.now()).forEach((x) =>
    add(id_ ? '⚠️ Tugas belum diselesaikan' : '⚠️ Task not finished', x.n, { at: new Date(x.e) }));

  if (tasks.some((x) => !x.d)) {
    const msg = id_ ? 'Kamu masih punya tugas yang belum selesai' : 'You still have unfinished tasks';
    if (s.rem === 'daily') add('AryNotes', msg, { on: { hour: 9, minute: 0, second: 0 } });
    if (s.rem === 'weekly') add('AryNotes', msg, { on: { weekday: 2, hour: 9, minute: 0, second: 0 } });
    if (s.rem === 'custom')
      s.cd.forEach((d) => add('AryNotes', msg, { on: { weekday: d + 1, hour: s.ch, minute: s.cm, second: s.cs } }));
  }
  if (list.length) await LocalNotifications.schedule({ notifications: list });
}