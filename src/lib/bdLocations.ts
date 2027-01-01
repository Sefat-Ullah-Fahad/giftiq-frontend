import type { DeliveryInfo } from '@/types';

export interface BdDivision {
  id: string;
  name: string;
  bn: string;
}

export interface BdDistrict {
  id: string;
  divisionId: string;
  name: string;
  bn: string;
}

export interface BdUpazila {
  id: string;
  districtId: string;
  name: string;
  bn: string;
}

export interface BdCityCorpSummary {
  id: string;
  divisionId: string;
  districtId: string;
  name: string;
  bn: string;
  shortTag: string;
  wardCount: number;
}

export interface BdGeoCore {
  divisions: BdDivision[];
  districts: BdDistrict[];
  upazilas: BdUpazila[];
  cityCorporations: BdCityCorpSummary[];
}

export type BdAreaTuple = [en: string, bn: string];

export interface BdCityCorpWard {
  ward: number;
  label: string;
  thanas?: string[];
  areas: BdAreaTuple[];
}

export interface BdCityCorpDetail {
  id: string;
  name: string;
  bn: string;
  divisionId: string;
  districtId: string;
  shortTag: string;
  thanas: string[];
  wards: BdCityCorpWard[];
}

// [thana, postOffice, postcode, upazilaId, cityCorpId]
export type BdPostcodeTuple = [string, string, string, string, string];

export const UNION_WARD_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export const BN_DIGITS: Record<string, string> = {
  '0': '০',
  '1': '১',
  '2': '২',
  '3': '৩',
  '4': '৪',
  '5': '৫',
  '6': '৬',
  '7': '৭',
  '8': '৮',
  '9': '৯',
};

export function toBnNumber(n: number | string): string {
  return String(n).replace(/\d/g, (d) => BN_DIGITS[d] || d);
}

let corePromise: Promise<BdGeoCore> | null = null;
let unionsPromise: Promise<Record<string, BdAreaTuple[]>> | null = null;
let cityCorpsPromise: Promise<Record<string, BdCityCorpDetail>> | null = null;
let postcodesPromise: Promise<Record<string, BdPostcodeTuple[]>> | null = null;

export function loadBdGeoCore(): Promise<BdGeoCore> {
  if (!corePromise) {
    corePromise = fetch('/data/bd-geo-core.json').then((res) => {
      if (!res.ok) throw new Error('Failed to load Bangladesh locations.');
      return res.json() as Promise<BdGeoCore>;
    });
  }
  return corePromise;
}

export function loadBdUnions(): Promise<Record<string, BdAreaTuple[]>> {
  if (!unionsPromise) {
    unionsPromise = fetch('/data/bd-unions.json').then((res) => {
      if (!res.ok) throw new Error('Failed to load Bangladesh unions.');
      return res.json() as Promise<Record<string, BdAreaTuple[]>>;
    });
  }
  return unionsPromise;
}

export function loadBdCityCorps(): Promise<Record<string, BdCityCorpDetail>> {
  if (!cityCorpsPromise) {
    cityCorpsPromise = fetch('/data/bd-city-corps.json').then((res) => {
      if (!res.ok) throw new Error('Failed to load city corporation data.');
      return res.json() as Promise<Record<string, BdCityCorpDetail>>;
    });
  }
  return cityCorpsPromise;
}

export function loadBdPostcodes(): Promise<Record<string, BdPostcodeTuple[]>> {
  if (!postcodesPromise) {
    postcodesPromise = fetch('/data/bd-postcodes.json').then((res) => {
      if (!res.ok) throw new Error('Failed to load postal codes.');
      return res.json() as Promise<Record<string, BdPostcodeTuple[]>>;
    });
  }
  return postcodesPromise;
}

export function findMatchingPostcode(
  postcodes: BdPostcodeTuple[] | undefined,
  opts: { upazilaId?: string; thana?: string; area?: string; cityCorpId?: string }
): string | null {
  if (!postcodes || postcodes.length === 0) return null;

  if (opts.upazilaId) {
    const byUpazila = postcodes.find((p) => p[3] === opts.upazilaId);
    if (byUpazila) return byUpazila[2];
  }

  const areaLower = (opts.area || '').trim().toLowerCase();
  const thanaLower = (opts.thana || '').trim().toLowerCase();

  if (areaLower) {
    const byArea = postcodes.find(
      (p) =>
        p[1].toLowerCase().includes(areaLower) ||
        areaLower.includes(p[1].toLowerCase()) ||
        (p[0] && areaLower.includes(p[0].toLowerCase()))
    );
    if (byArea) return byArea[2];
  }

  if (thanaLower) {
    const byThana = postcodes.find(
      (p) =>
        p[0] &&
        (p[0].toLowerCase() === thanaLower ||
          p[0].toLowerCase().includes(thanaLower) ||
          thanaLower.includes(p[0].toLowerCase()))
    );
    if (byThana) return byThana[2];
  }

  if (opts.cityCorpId) {
    const byCc = postcodes.find((p) => p[4] === opts.cityCorpId);
    if (byCc) return byCc[2];
  }

  return null;
}

export function isInsideDhakaCityCorp(cityCorpName?: string, districtName?: string): boolean {
  const cc = (cityCorpName || '').toLowerCase();
  if (cc.includes('dhaka north') || cc.includes('dhaka south')) return true;
  if (!cityCorpName && (districtName || '').toLowerCase() === 'dhaka city') return true;
  return false;
}

export function formatFullDeliveryAddress(delivery: Partial<DeliveryInfo>): string {
  const parts: string[] = [];
  if (delivery.recipientAddress?.trim()) parts.push(delivery.recipientAddress.trim());
  const areaText = delivery.area?.trim() || '';
  const unionText = delivery.union?.trim() || '';
  // For a union address the area holds the union name (or 'Pourashava'), which the union part already says
  const areaRepeatsUnion =
    Boolean(unionText) && (areaText === unionText || /^pourashava$/i.test(areaText));
  if (areaText && !areaRepeatsUnion && areaText !== delivery.recipientAddress?.trim()) {
    parts.push(delivery.area.trim());
  }
  if (delivery.ward?.trim()) {
    const w = delivery.ward.trim();
    const formattedWard = /^ward/i.test(w) ? w : `Ward ${w}`;
    // If user selected a specific area already mentioned in the ward label, show compact ward number
    if (
      delivery.area?.trim() &&
      formattedWard.includes('—') &&
      formattedWard.toLowerCase().includes(delivery.area.trim().toLowerCase())
    ) {
      parts.push(formattedWard.split('—')[0].trim());
    } else {
      parts.push(formattedWard);
    }
  }
  if (delivery.union?.trim()) {
    const u = delivery.union.trim();
    parts.push(/union|pourashava|municipality/i.test(u) ? u : `${u} Union`);
  }
  if (delivery.thana?.trim()) parts.push(delivery.thana.trim());
  if (delivery.cityCorporation?.trim()) {
    parts.push(delivery.cityCorporation.trim());
  } else if (delivery.district?.trim()) {
    parts.push(`${delivery.district.trim()} District`);
  }
  if (delivery.division?.trim()) {
    const div = delivery.division.trim();
    parts.push(/division/i.test(div) ? div : `${div} Division`);
  }
  const joined = parts.join(', ');
  return delivery.postalCode?.trim() ? `${joined} - ${delivery.postalCode.trim()}` : joined;
}
