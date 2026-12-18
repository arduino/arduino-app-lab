import { SelectItem } from '../essential/select';
import { SecurityProtocols } from './network.type';

export const securityProtocols: SelectItem[] = [
  { id: SecurityProtocols.WEP, label: 'WEP' },
  { id: SecurityProtocols.WPA, label: 'WPA' },
  { id: SecurityProtocols.WPA2, label: 'WPA2' },
  { id: SecurityProtocols.WPA3, label: 'WPA3' },
];
