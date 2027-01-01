'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Lock, MapPin, Trees } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import {
  formatFullDeliveryAddress,
  isInsideDhakaCityCorp,
  loadBdCityCorps,
  loadBdGeoCore,
  loadBdUnions,
  type BdAreaTuple,
  type BdCityCorpDetail,
  type BdGeoCore,
} from '@/lib/bdLocations';
import type { DeliveryInfo } from '@/types';
import { Input, Select } from '@/components/ui';

interface BangladeshLocationSelectorProps {
  delivery: DeliveryInfo;
  onChange: (patch: Partial<DeliveryInfo>) => void;
}

const POURASHAVA_VALUE = '__POURASHAVA__';
// Thana option values carry where the thana belongs, because one name can sit both inside a
// City Corporation and in the upazila list of the same district (e.g. Bandar, Narayanganj).
const CC_PREFIX = 'cc:';
const UP_PREFIX = 'up:';

/** Everything below the district is cleared when a higher level changes. */
const CLEARED_BELOW_DISTRICT: Partial<DeliveryInfo> = {
  areaType: undefined,
  cityCorporation: '',
  thana: '',
  union: '',
  ward: '',
  area: '',
  postalCode: '',
};

function bilingual(name: string, bn?: string) {
  return bn && bn !== name ? `${name} (${bn})` : name;
}

export function BangladeshLocationSelector({
  delivery,
  onChange,
}: BangladeshLocationSelectorProps) {
  const { tr, num } = useLanguage();
  const [core, setCore] = useState<BdGeoCore | null>(null);
  const [unionsMap, setUnionsMap] = useState<Record<string, BdAreaTuple[]> | null>(null);
  const [cityCorpsMap, setCityCorpsMap] = useState<Record<string, BdCityCorpDetail> | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadBdGeoCore()
      .then((data) => {
        if (active) setCore(data);
      })
      .catch(() => {
        if (active) setLoadError('Could not load Bangladesh location list. Please refresh.');
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedDivision = useMemo(
    () =>
      delivery.division
        ? core?.divisions.find((d) => d.name.toLowerCase() === delivery.division.toLowerCase()) || null
        : null,
    [core, delivery.division]
  );

  const districtsInDivision = useMemo(
    () => (core && selectedDivision ? core.districts.filter((d) => d.divisionId === selectedDivision.id) : []),
    [core, selectedDivision]
  );

  const selectedDistrict = useMemo(() => {
    if (!districtsInDivision.length || !delivery.district) return null;
    const rawDist = delivery.district.replace(/\s+City$/i, '').trim().toLowerCase();
    return (
      districtsInDivision.find((d) => d.name.toLowerCase() === rawDist) ||
      districtsInDivision.find((d) => d.name.toLowerCase() === delivery.district.toLowerCase()) ||
      null
    );
  }, [districtsInDivision, delivery.district]);

  const cityCorpsInDistrict = useMemo(
    () =>
      core && selectedDistrict
        ? core.cityCorporations.filter((cc) => cc.districtId === selectedDistrict.id)
        : [],
    [core, selectedDistrict]
  );
  const hasCityCorp = cityCorpsInDistrict.length > 0;

  const upazilasInDistrict = useMemo(
    () => (core && selectedDistrict ? core.upazilas.filter((u) => u.districtId === selectedDistrict.id) : []),
    [core, selectedDistrict]
  );

  // City Corporation thanas are needed to list them next to the upazilas
  useEffect(() => {
    if (!hasCityCorp || cityCorpsMap) return;
    let active = true;
    loadBdCityCorps()
      .then((data) => {
        if (active) setCityCorpsMap(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [hasCityCorp, cityCorpsMap]);

  const areaType: 'city-corporation' | 'upazila' | null =
    delivery.areaType === 'city-corporation' || delivery.areaType === 'upazila' ? delivery.areaType : null;

  useEffect(() => {
    if (areaType !== 'upazila' || unionsMap) return;
    let active = true;
    loadBdUnions()
      .then((data) => {
        if (active) setUnionsMap(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [areaType, unionsMap]);

  const selectedCityCorpSummary = useMemo(
    () =>
      areaType === 'city-corporation' && delivery.cityCorporation
        ? cityCorpsInDistrict.find((c) => c.name === delivery.cityCorporation) || null
        : null,
    [areaType, cityCorpsInDistrict, delivery.cityCorporation]
  );
  const selectedCityCorpDetail =
    selectedCityCorpSummary && cityCorpsMap ? cityCorpsMap[selectedCityCorpSummary.id] || null : null;

  const selectedUpazila = useMemo(
    () => (areaType === 'upazila' ? upazilasInDistrict.find((u) => u.name === delivery.thana) || null : null),
    [areaType, upazilasInDistrict, delivery.thana]
  );

  const unionsInUpazila = useMemo(
    () => (selectedUpazila && unionsMap ? unionsMap[selectedUpazila.id] || [] : []),
    [selectedUpazila, unionsMap]
  );

  const thanaValue =
    areaType === 'city-corporation' && selectedCityCorpSummary && delivery.thana
      ? `${CC_PREFIX}${selectedCityCorpSummary.id}:${delivery.thana}`
      : selectedUpazila
      ? `${UP_PREFIX}${selectedUpazila.id}`
      : '';

  // Named places in the chosen City Corporation, narrowed to the chosen thana when the data knows it
  const areaSuggestions = useMemo(() => {
    if (!selectedCityCorpDetail) return [];
    const thana = (delivery.thana || '').toLowerCase();
    const inThana = selectedCityCorpDetail.wards.filter((w) =>
      (w.thanas || []).some((t) => t.toLowerCase() === thana)
    );
    const wards = inThana.length > 0 ? inThana : selectedCityCorpDetail.wards;
    const seen = new Set<string>();
    const out: BdAreaTuple[] = [];
    for (const w of wards) {
      for (const a of w.areas) {
        if (!seen.has(a[0])) {
          seen.add(a[0]);
          out.push(a);
        }
      }
    }
    return out;
  }, [selectedCityCorpDetail, delivery.thana]);

  const handleDivisionSelect = (divId: string) => {
    const div = core?.divisions.find((d) => d.id === divId);
    onChange({ division: div?.name || '', district: '', ...CLEARED_BELOW_DISTRICT });
  };

  const handleDistrictSelect = (distId: string) => {
    const dist = core?.districts.find((d) => d.id === distId);
    if (!dist) {
      onChange({ district: '', ...CLEARED_BELOW_DISTRICT });
      return;
    }
    const distHasCc = core!.cityCorporations.some((c) => c.districtId === dist.id);
    onChange({
      district: dist.name,
      ...CLEARED_BELOW_DISTRICT,
      // Without a City Corporation in the district, the address can only be an upazila outside Dhaka
      ...(distHasCc ? {} : { areaType: 'upazila' as const, zone: 'outside-dhaka' as const }),
    });
  };

  const handleThanaSelect = (value: string) => {
    if (!selectedDistrict) return;
    if (value.startsWith(CC_PREFIX)) {
      const rest = value.slice(CC_PREFIX.length);
      const sep = rest.indexOf(':');
      const cc = cityCorpsInDistrict.find((c) => c.id === rest.slice(0, sep));
      if (!cc) return;
      onChange({
        areaType: 'city-corporation',
        cityCorporation: cc.name,
        thana: rest.slice(sep + 1),
        union: '',
        ward: '',
        area: '',
        postalCode: '',
        zone: isInsideDhakaCityCorp(cc.name, selectedDistrict.name) ? 'inside-dhaka' : 'outside-dhaka',
      });
      return;
    }
    if (value.startsWith(UP_PREFIX)) {
      const up = upazilasInDistrict.find((u) => u.id === value.slice(UP_PREFIX.length));
      if (!up) return;
      onChange({
        areaType: 'upazila',
        cityCorporation: '',
        thana: up.name,
        union: '',
        ward: '',
        area: '',
        postalCode: '',
        zone: 'outside-dhaka',
      });
      return;
    }
    onChange({
      ...CLEARED_BELOW_DISTRICT,
      ...(hasCityCorp ? {} : { areaType: 'upazila' as const }),
    });
  };

  const handleUnionSelect = (unionVal: string) => {
    if (unionVal === POURASHAVA_VALUE) {
      onChange({ union: `${delivery.thana || ''} Pourashava`.trim(), ward: '', area: 'Pourashava' });
      return;
    }
    onChange({ union: unionVal, ward: '', area: unionVal });
  };

  const fullPreview = formatFullDeliveryAddress({ ...delivery, ward: '', postalCode: '' });

  if (loadError) {
    return (
      <div className="p-3.5 rounded-xl bg-[#FDF2F3] border border-[#EBC7CC] text-xs text-[#9E3D47]">
        {tr(
          'Could not load the list of areas. Please refresh the page.',
          'এলাকার তালিকা লোড হয়নি। দয়া করে পেজটি রিফ্রেশ করুন।'
        )}
      </div>
    );
  }

  const thanaReady = Boolean(selectedDistrict) && (!hasCityCorp || Boolean(cityCorpsMap));
  const areaListId = 'bd-cc-area-suggestions';

  return (
    <div className="space-y-3.5">
      {/* Division & District */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="min-w-0">
          <label className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs font-medium text-[#5A514D] mb-1">
            <span>{tr('Division *', 'বিভাগ *')}</span>
            {core && (
              <span className="text-[0.625rem] text-[#8E817A] tabular-nums">
                {num(core.divisions.length)} {tr('divisions', 'টি বিভাগ')}
              </span>
            )}
          </label>
          <Select
            required
            value={selectedDivision?.id || ''}
            disabled={!core}
            onChange={(e) => handleDivisionSelect(e.target.value)}
            className="bg-[#FAF6F2]"
          >
            <option value="">
              {!core ? tr('Loading divisions…', 'বিভাগ লোড হচ্ছে…') : tr('Select Division', 'বিভাগ বেছে নিন')}
            </option>
            {core?.divisions.map((div) => (
              <option key={div.id} value={div.id}>
                {bilingual(div.name, div.bn)}
              </option>
            ))}
          </Select>
        </div>

        <div className="min-w-0">
          <label className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs font-medium text-[#5A514D] mb-1">
            <span>{tr('District *', 'জেলা *')}</span>
            {districtsInDivision.length > 0 && (
              <span className="text-[0.625rem] text-[#8E817A] tabular-nums">
                {num(districtsInDivision.length)} {tr('districts', 'টি জেলা')}
              </span>
            )}
          </label>
          <Select
            required
            value={selectedDistrict?.id || ''}
            disabled={!core || !selectedDivision || districtsInDivision.length === 0}
            onChange={(e) => handleDistrictSelect(e.target.value)}
            className="bg-[#FAF6F2]"
          >
            <option value="">
              {!selectedDivision
                ? tr('Select Division first', 'প্রথমে বিভাগ বেছে নিন')
                : tr('Select District', 'জেলা বেছে নিন')}
            </option>
            {districtsInDivision.map((dist) => (
              <option key={dist.id} value={dist.id}>
                {bilingual(dist.name, dist.bn)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Thana / Upazila: the choice decides City Corporation or Union by itself */}
      {selectedDistrict && (
        <div className="space-y-3.5 p-3.5 sm:p-4 rounded-xl bg-[#FCF9F6] border border-[#E7DDD5] min-w-0">
          <div className="min-w-0">
            <label className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs font-medium text-[#5A514D] mb-1">
              <span>{tr('Thana / Upazila *', 'থানা / উপজেলা *')}</span>
            </label>
            <Select
              required
              value={thanaValue}
              disabled={!thanaReady}
              onChange={(e) => handleThanaSelect(e.target.value)}
              className="bg-white"
            >
              <option value="">
                {!thanaReady
                  ? tr('Loading thanas…', 'থানা লোড হচ্ছে…')
                  : tr('Select Thana / Upazila', 'থানা / উপজেলা বেছে নিন')}
              </option>
              {hasCityCorp && cityCorpsMap
                ? cityCorpsInDistrict.map((cc) => {
                    const detail = cityCorpsMap[cc.id];
                    if (!detail) return null;
                    return (
                      <optgroup key={cc.id} label={`${cc.name} — ${cc.bn}`}>
                        {detail.thanas.map((t) => (
                          <option key={`${cc.id}-${t}`} value={`${CC_PREFIX}${cc.id}:${t}`}>
                            {t}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })
                : null}
              {hasCityCorp ? (
                <optgroup label={tr('Upazila (outside the City Corporation)', 'উপজেলা (সিটি কর্পোরেশনের বাইরে)')}>
                  {upazilasInDistrict.map((u) => (
                    <option key={u.id} value={`${UP_PREFIX}${u.id}`}>
                      {bilingual(u.name, u.bn)}
                    </option>
                  ))}
                </optgroup>
              ) : (
                upazilasInDistrict.map((u) => (
                  <option key={u.id} value={`${UP_PREFIX}${u.id}`}>
                    {bilingual(u.name, u.bn)}
                  </option>
                ))
              )}
            </Select>
          </div>

          {/* Auto-detected area type: shown, never edited */}
          {areaType && (thanaValue || !hasCityCorp) && (
            <div
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#F4EDE7] border border-[#E7DDD5] min-w-0"
              aria-live="polite"
            >
              {areaType === 'city-corporation' ? (
                <Building2 className="w-4 h-4 shrink-0 text-[#B86B77]" />
              ) : (
                <Trees className="w-4 h-4 shrink-0 text-[#6F6561]" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[0.625rem] uppercase tracking-wide text-[#8E817A]">
                  {areaType === 'city-corporation'
                    ? tr('City Corporation', 'সিটি কর্পোরেশন')
                    : tr('Area type', 'এলাকার ধরন')}
                </p>
                <p className="text-xs sm:text-sm font-semibold text-[#231F20] break-words">
                  {areaType === 'city-corporation'
                    ? selectedCityCorpSummary
                      ? `${selectedCityCorpSummary.name} (${selectedCityCorpSummary.bn})`
                      : delivery.cityCorporation
                    : tr('Upazila / Union', 'উপজেলা / ইউনিয়ন')}
                </p>
              </div>
              <Lock
                className="w-3.5 h-3.5 shrink-0 text-[#8E817A]"
                aria-label={tr('Set automatically from the thana', 'থানা থেকে নিজে থেকেই ঠিক হয়েছে')}
              />
            </div>
          )}

          {/* City Corporation: area / place name, with suggestions from the list */}
          {areaType === 'city-corporation' && thanaValue && (
            <div className="min-w-0">
              <label className="block text-xs font-medium text-[#5A514D] mb-1">
                {tr('Area / Place Name *', 'এলাকা / মহল্লা *')}
              </label>
              <Input
                required
                type="text"
                list={areaListId}
                value={delivery.area || ''}
                onChange={(e) => onChange({ area: e.target.value })}
                placeholder={tr('Start typing, e.g. Banani, Mirpur 10', 'লিখতে শুরু করুন, যেমন: বনানী, মিরপুর ১০')}
                className="bg-white"
              />
              <datalist id={areaListId}>
                {areaSuggestions.map(([en, bn]) => (
                  <option key={en} value={en}>
                    {bn || undefined}
                  </option>
                ))}
              </datalist>
            </div>
          )}

          {/* Upazila: union / pourashava */}
          {areaType === 'upazila' && selectedUpazila && (
            <div className="min-w-0">
              <label className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs font-medium text-[#5A514D] mb-1">
                <span>{tr('Union / Pourashava *', 'ইউনিয়ন / পৌরসভা *')}</span>
                {unionsMap && (
                  <span className="text-[0.625rem] text-[#8E817A] tabular-nums shrink-0">
                    {num(unionsInUpazila.length)} {tr('unions', 'টি ইউনিয়ন')}
                  </span>
                )}
              </label>
              <Select
                required
                value={
                  delivery.union && /pourashava$/i.test(delivery.union) ? POURASHAVA_VALUE : delivery.union || ''
                }
                disabled={!unionsMap}
                onChange={(e) => handleUnionSelect(e.target.value)}
                className="bg-white"
              >
                <option value="">
                  {!unionsMap ? tr('Loading unions…', 'ইউনিয়ন লোড হচ্ছে…') : tr('Select Union', 'ইউনিয়ন বেছে নিন')}
                </option>
                {unionsInUpazila.map(([en, bn], idx) => (
                  <option key={`${en}-${idx}`} value={en}>
                    {bilingual(en, bn)}
                  </option>
                ))}
                <option value={POURASHAVA_VALUE}>
                  {selectedUpazila.name} Pourashava / Municipality (পৌরসভা)
                </option>
              </Select>
            </div>
          )}
        </div>
      )}

      {/* Full address */}
      <div className="min-w-0">
        <label className="block text-xs font-medium text-[#5A514D] mb-1">
          {tr('Full Address (house, road, village, landmark) *', 'পূর্ণ ঠিকানা (বাসা, রোড, গ্রাম, পরিচিত জায়গা) *')}
        </label>
        <Input
          required
          type="text"
          autoComplete="street-address"
          value={delivery.recipientAddress}
          onChange={(e) => onChange({ recipientAddress: e.target.value })}
          placeholder={
            areaType === 'city-corporation'
              ? tr('e.g. House 12, Road 5, Block C, Flat 4B', 'যেমন: বাসা ১২, রোড ৫, ব্লক সি, ফ্ল্যাট ৪বি')
              : tr('e.g. village name, bazar / para, house or landmark', 'যেমন: গ্রামের নাম, বাজার / পাড়া, বাড়ি বা পরিচিত জায়গা')
          }
        />
      </div>

      {fullPreview && (
        <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-[#FAF6F2] border border-[#E7DDD5] text-xs text-[#5A514D] min-w-0">
          <MapPin className="w-3.5 h-3.5 text-[#B86B77] shrink-0 mt-0.5" />
          <p className="leading-relaxed break-words min-w-0">
            <span className="font-semibold text-[#231F20]">{tr('Delivery to: ', 'ডেলিভারি ঠিকানা: ')}</span>
            {fullPreview}
          </p>
        </div>
      )}
    </div>
  );
}
