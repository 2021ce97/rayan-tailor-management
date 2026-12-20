import type { MeasurementField } from '../types';
export const garments = [
  { id: 'perahan_tunban', key: 'perahan_tunban', nameEn: 'Kamiz and tunban', nameFa: 'پیراهن تنبان', namePs: 'کمیس پرتوګ' },
  { id: 'wescott', key: 'wescott', nameEn: 'Waistcoat', nameFa: 'واسکت', namePs: 'واسکټ' },
];

export const fields: MeasurementField[] = garments.flatMap((garment, index) =>
  (index === 0 ? 'Length Shoulder Sleeve Collar Chest Side Waist Hem Trouser Cuff' : 'Length Shoulder Collar Chest Waist Hip').split(' ').map(label => {
    const key = garment.key + '_' + label.toLowerCase();
    return { id: key, key, labelEn: label, labelFa: label, labelPs: label, garmentCategory: garment.key, unit: 'in' };
  })
);

export const demoActive = location.pathname === '/demo' && sessionStorage.getItem('tailor-demo-session') === 'active';

export function enterDemo() {
  sessionStorage.setItem('tailor-demo-session', 'active');
  location.assign('/demo');
}

export function leaveDemo() {
  sessionStorage.removeItem('tailor-demo-session');
  location.replace('/login');
}