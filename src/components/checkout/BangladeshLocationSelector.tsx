'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Building2, MapPin, Search, Trees, X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import {
  findMatchingPostcode,
  formatFullDeliveryAddress,
  isInsideDhakaCityCorp,
  loadBdCityCorps,
  loadBdGeoCore,
  loadBdPostcodes,
  loadBdUnions,
  toBnNumber,
  UNION_WARD_NUMBERS,
  type BdAreaTuple,
  type BdCityCorpDetail,
  type BdGeoCore,
  type BdPostcodeTuple,
} from '@/lib/bdLocations';
import type { DeliveryInfo } from '@/types';
import { Input, Select } from '@/components/ui';

interface BangladeshLocationSelectorProps {
  delivery: DeliveryInfo;
  onChange: (patch: Partial<DeliveryInfo>) => void;
}

const POURASHAVA_VALUE = '__POURASHAVA__';
const OTHER_AREA_VALUE = '__OTHER_AREA__';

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
  const [postcodesMap, setPostcodesMap] = useState<Record<string, BdPostcodeTuple[]> | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [areaSearch, setAreaSearch] = useState('');
  const [customAreaMode, setCustomAreaMode] = useState(false);

  // Load core divisions/districts/upazilas/city corporations index immediately
  useEffect(() => {
    let active = true;
    loadBdGeoCore()
      .then((data) => {
        if (!active) return;
        setCore(data);
      })
      .catch(() => {
        if (active) setLoadError('Could not load Bangladesh location list. Please refresh.');
      });
    loadBdPostcodes()
      .then((data) => {
        if (active) setPostcodesMap(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Derive selected division & district (no auto-selection for new users)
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
  const effectiveAreaType: 'city-corporation' | 'upazila' | null = !selectedDistrict
    ? null
    : hasCityCorp
    ? delivery.areaType === 'city-corporation' || delivery.areaType === 'upazila'
      ? delivery.areaType
      : null
    : 'upazila';

  // Lazily load City Corps detail when needed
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

  // Lazily load Unions when in Upazila mode
  useEffect(() => {
    if (effectiveAreaType !== 'upazila' || unionsMap) return;
    let active = true;
    loadBdUnions()
      .then((data) => {
        if (active) setUnionsMap(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [effectiveAreaType, unionsMap]);

  // Derive selected city corp detail (no auto-selection)
  const selectedCityCorpSummary = useMemo(() => {
    if (!cityCorpsInDistrict.length || !delivery.cityCorporation) return null;
    return cityCorpsInDistrict.find((c) => c.name === delivery.cityCorporation) || null;
  }, [cityCorpsInDistrict, delivery.cityCorporation]);

  const selectedCityCorpDetail =
    selectedCityCorpSummary && cityCorpsMap ? cityCorpsMap[selectedCityCorpSummary.id] || null : null;

  // Derive upazilas & unions
  const upazilasInDistrict = useMemo(
    () => (core && selectedDistrict ? core.upazilas.filter((u) => u.districtId === selectedDistrict.id) : []),
    [core, selectedDistrict]
  );

  const selectedUpazila = useMemo(
    () => upazilasInDistrict.find((u) => u.name === delivery.thana) || null,
    [upazilasInDistrict, delivery.thana]
  );

  const unionsInUpazila = useMemo(
    () => (selectedUpazila && unionsMap ? unionsMap[selectedUpazila.id] || [] : []),
    [selectedUpazila, unionsMap]
  );

  // City Corp Wards (optionally filtered by thana when ward carries thana metadata)
  const visibleWards = useMemo(() => {
    if (!selectedCityCorpDetail) return [];
    const thanaFilter = (delivery.thana || '').trim().toLowerCase();
    if (!thanaFilter) return selectedCityCorpDetail.wards;
    const matched = selectedCityCorpDetail.wards.filter(
      (w) => w.thanas && w.thanas.some((t) => t.toLowerCase().includes(thanaFilter) || thanaFilter.includes(t.toLowerCase()))
    );
    return matched.length > 0 ? matched : selectedCityCorpDetail.wards;
  }, [selectedCityCorpDetail, delivery.thana]);

  const selectedWardObj = useMemo(() => {
    if (!selectedCityCorpDetail || !delivery.ward) return null;
    const wNum = parseInt(delivery.ward.replace(/\D/g, ''), 10);
    if (!wNum) return null;
    return selectedCityCorpDetail.wards.find((w) => w.ward === wNum) || null;
  }, [selectedCityCorpDetail, delivery.ward]);

  // Quick search across ALL named areas in the selected City Corporation
  const areaSearchMatches = useMemo(() => {
    const q = areaSearch.trim().toLowerCase();
    if (!q || !selectedCityCorpDetail) return [];
    const results: Array<{ ward: number; wardLabel: string; areaEn: string; areaBn: string; thana?: string }> = [];
    for (const w of selectedCityCorpDetail.wards) {
      for (const [en, bn] of w.areas) {
        if (en.toLowerCase().includes(q) || (bn && bn.toLowerCase().includes(q))) {
          results.push({
            ward: w.ward,
            wardLabel: w.label,
            areaEn: en,
            areaBn: bn,
            thana: w.thanas?.[0],
          });
          if (results.length >= 16) return results;
        }
      }
    }
    return results;
  }, [areaSearch, selectedCityCorpDetail]);

  const applyPostcodeIfFound = (
    districtId: string,
    opts: { upazilaId?: string; thana?: string; area?: string; cityCorpId?: string }
  ) => {
    const code = findMatchingPostcode(postcodesMap?.[districtId], opts);
    return code || undefined;
  };

  // Handlers
  const handleDivisionSelect = (divId: string) => {
    if (!core) return;
    setAreaSearch('');
    setCustomAreaMode(false);
    const div = core.divisions.find((d) => d.id === divId);
    if (!div) {
      onChange({
        division: '',
        district: '',
        areaType: undefined,
        cityCorporation: '',
        thana: '',
        union: '',
        ward: '',
        area: '',
        postalCode: '',
      });
      return;
    }
    onChange({
      division: div.name,
      district: '',
      areaType: undefined,
      cityCorporation: '',
      thana: '',
      union: '',
      ward: '',
      area: '',
      postalCode: '',
    });
  };

  const handleDistrictSelect = (distId: string) => {
    if (!core) return;
    setAreaSearch('');
    setCustomAreaMode(false);
    const dist = core.districts.find((d) => d.id === distId);
    if (!dist) {
      onChange({
        district: '',
        areaType: undefined,
        cityCorporation: '',
        thana: '',
        union: '',
        ward: '',
        area: '',
        postalCode: '',
      });
      return;
    }
    const dCCs = core.cityCorporations.filter((c) => c.districtId === dist.id);
    onChange({
      district: dist.name,
      areaType: dCCs.length > 0 ? undefined : 'upazila',
      cityCorporation: '',
      thana: '',
      union: '',
      ward: '',
      area: '',
      postalCode: '',
      zone: dist.name.toLowerCase() === 'dhaka' ? 'inside-dhaka' : 'outside-dhaka',
    });
  };

  const handleAreaTypeSwitch = (nextType: 'city-corporation' | 'upazila') => {
    if (!selectedDistrict) return;
    setAreaSearch('');
    setCustomAreaMode(false);
    onChange({
      areaType: nextType,
      cityCorporation: '',
      thana: '',
      union: '',
      ward: '',
      area: '',
      postalCode: '',
      zone:
        nextType === 'city-corporation' && selectedDistrict.name.toLowerCase() === 'dhaka'
          ? 'inside-dhaka'
          : 'outside-dhaka',
    });
  };

  const handleCityCorpSelect = (ccId: string) => {
    setAreaSearch('');
    setCustomAreaMode(false);
    const cc = cityCorpsInDistrict.find((c) => c.id === ccId);
    if (!cc || !selectedDistrict) {
      onChange({
        areaType: 'city-corporation',
        cityCorporation: '',
        thana: '',
        union: '',
        ward: '',
        area: '',
        postalCode: '',
      });
      return;
    }
    onChange({
      areaType: 'city-corporation',
      cityCorporation: cc.name,
      thana: '',
      union: '',
      ward: '',
      area: '',
      postalCode: applyPostcodeIfFound(selectedDistrict.id, { cityCorpId: cc.id }) || '',
      zone: isInsideDhakaCityCorp(cc.name, selectedDistrict.name) ? 'inside-dhaka' : 'outside-dhaka',
    });
  };

  const handleCcThanaSelect = (thana: string) => {
    if (!selectedDistrict) return;
    const suggestedCode = thana
      ? applyPostcodeIfFound(selectedDistrict.id, {
          thana,
          cityCorpId: selectedCityCorpSummary?.id,
        })
      : undefined;
    onChange({
      thana,
      ward: '',
      area: '',
      ...(suggestedCode ? { postalCode: suggestedCode } : {}),
    });
  };

  const handleCcWardSelect = (wardValue: string) => {
    setCustomAreaMode(false);
    const wNum = parseInt(wardValue, 10);
    const wardObj = selectedCityCorpDetail?.wards.find((w) => w.ward === wNum);
    const autoArea = wardObj && wardObj.areas.length === 1 ? wardObj.areas[0][0] : '';
    const autoThana =
      !delivery.thana && wardObj?.thanas && wardObj.thanas.length > 0 ? wardObj.thanas[0] : delivery.thana;
    const suggestedCode =
      selectedDistrict && (autoArea || autoThana)
        ? applyPostcodeIfFound(selectedDistrict.id, {
            area: autoArea,
            thana: autoThana,
            cityCorpId: selectedCityCorpSummary?.id,
          })
        : undefined;
    onChange({
      ward: wardObj ? wardObj.label : wardValue ? `Ward ${wardValue}` : '',
      area: autoArea,
      ...(autoThana && !delivery.thana ? { thana: autoThana } : {}),
      ...(suggestedCode ? { postalCode: suggestedCode } : {}),
    });
  };

  const handleCcAreaSelect = (areaValue: string) => {
    if (areaValue === OTHER_AREA_VALUE) {
      setCustomAreaMode(true);
      onChange({ area: '' });
      return;
    }
    setCustomAreaMode(false);
    const suggestedCode = selectedDistrict
      ? applyPostcodeIfFound(selectedDistrict.id, {
          area: areaValue,
          thana: delivery.thana,
          cityCorpId: selectedCityCorpSummary?.id,
        })
      : undefined;
    onChange({
      area: areaValue,
      ...(suggestedCode ? { postalCode: suggestedCode } : {}),
    });
  };

  const handlePickSearchArea = (match: {
    ward: number;
    wardLabel: string;
    areaEn: string;
    areaBn: string;
    thana?: string;
  }) => {
    setAreaSearch('');
    setCustomAreaMode(false);
    const suggestedCode = selectedDistrict
      ? applyPostcodeIfFound(selectedDistrict.id, {
          area: match.areaEn,
          thana: match.thana || delivery.thana,
          cityCorpId: selectedCityCorpSummary?.id,
        })
      : undefined;
    onChange({
      ward: match.wardLabel || `Ward ${match.ward}`,
      area: match.areaEn,
      ...(match.thana ? { thana: match.thana } : {}),
      ...(suggestedCode ? { postalCode: suggestedCode } : {}),
    });
  };

  const handleUpazilaSelect = (upazilaId: string) => {
    if (!selectedDistrict) return;
    const up = upazilasInDistrict.find((u) => u.id === upazilaId);
    if (!up) {
      onChange({ thana: '', union: '', ward: '', area: '' });
      return;
    }
    const suggestedCode = applyPostcodeIfFound(selectedDistrict.id, {
      upazilaId: up.id,
      thana: up.name,
    });
    onChange({
      thana: up.name,
      union: '',
      ward: '',
      area: '',
      postalCode: suggestedCode || '',
    });
  };

  const handleUnionSelect = (unionVal: string) => {
    if (unionVal === POURASHAVA_VALUE) {
      onChange({
        union: `${delivery.thana || ''} Pourashava`.trim(),
        ward: '',
        area: 'Pourashava',
      });
      return;
    }
    onChange({
      union: unionVal,
      ward: '',
      area: unionVal,
    });
  };

  const fullPreview = formatFullDeliveryAddress(delivery);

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

  return (
    <div className="space-y-3.5">
      {/* Row 1: Division & District */}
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
              {!core
                ? tr('Loading divisions…', 'বিভাগ লোড হচ্ছে…')
                : tr('Select Division', 'বিভাগ বেছে নিন')}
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

      {/* Area Type Toggle when District has a City Corporation */}
      {hasCityCorp && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#5A514D]">
            {tr('Area Type *', 'এলাকার ধরন *')}
          </p>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 p-1 bg-[#F4EDE7] rounded-xl border border-[#E7DDD5]">
            <button
              type="button"
              onClick={() => handleAreaTypeSwitch('city-corporation')}
              className={`min-w-0 min-h-[42px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                effectiveAreaType === 'city-corporation'
                  ? 'bg-white text-[#231F20] shadow-xs ring-1 ring-[#B86B77]/30'
                  : 'text-[#6F6561] hover:text-[#231F20]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 shrink-0 text-[#B86B77]" />
              <span className="truncate">{tr('City Corporation', 'সিটি কর্পোরেশন')}</span>
            </button>
            <button
              type="button"
              onClick={() => handleAreaTypeSwitch('upazila')}
              className={`min-w-0 min-h-[42px] inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                effectiveAreaType === 'upazila'
                  ? 'bg-white text-[#231F20] shadow-xs ring-1 ring-[#B86B77]/30'
                  : 'text-[#6F6561] hover:text-[#231F20]'
              }`}
            >
              <Trees className="w-3.5 h-3.5 shrink-0 text-[#6F6561]" />
              <span className="truncate">{tr('Upazila / Union', 'উপজেলা / ইউনিয়ন')}</span>
            </button>
          </div>
        </div>
      )}

      {/* CITY CORPORATION FLOW */}
      {effectiveAreaType === 'city-corporation' && (
        <div className="space-y-3.5 p-3.5 sm:p-4 rounded-xl bg-[#FCF9F6] border border-[#E7DDD5]">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 min-w-0">
              <label className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs font-medium text-[#5A514D] mb-1">
                <span>{tr('City Corporation *', 'সিটি কর্পোরেশন *')}</span>
                {selectedCityCorpSummary && (
                  <span className="text-[0.625rem] text-[#8E817A] tabular-nums">
                    {num(selectedCityCorpSummary.wardCount)} {tr('wards', 'টি ওয়ার্ড')}
                  </span>
                )}
              </label>
              <Select
                required
                value={selectedCityCorpSummary?.id || ''}
                onChange={(e) => handleCityCorpSelect(e.target.value)}
                className="bg-white"
              >
                <option value="">
                  {tr('Select City Corporation', 'সিটি কর্পোরেশন বেছে নিন')}
                </option>
                {cityCorpsInDistrict.map((cc) => (
                  <option key={cc.id} value={cc.id}>
                    {cc.name} ({cc.shortTag}) — {cc.bn}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Quick search any area inside this City Corporation */}
          {selectedCityCorpDetail && (
            <div className="relative">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#8E817A] absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  value={areaSearch}
                  onChange={(e) => setAreaSearch(e.target.value)}
                  placeholder={tr(
                    `Search area in ${selectedCityCorpDetail.shortTag} (e.g. Banani, Mirpur, Dhanmondi)…`,
                    `${selectedCityCorpDetail.shortTag}-এর এলাকা খুঁজুন (যেমন: বনানী, মিরপুর, ধানমন্ডি)…`
                  )}
                  className="w-full min-w-0 pl-9 pr-9 py-2.5 sm:py-2 text-base sm:text-xs bg-white border border-[#E7DDD5] rounded-xl text-[#231F20] placeholder:text-[#9A8E88] focus:border-[#B86B77] transition-colors"
                />
                {areaSearch && (
                  <button
                    type="button"
                    onClick={() => setAreaSearch('')}
                    aria-label={tr('Clear area search', 'খোঁজ মুছুন')}
                    className="absolute right-2.5 p-1 text-[#8E817A] hover:text-[#231F20] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {areaSearch.trim() && (
                <div className="absolute z-20 left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-white border border-[#E7DDD5] rounded-xl shadow-lg divide-y divide-[#F4EDE7]">
                  {areaSearchMatches.length === 0 ? (
                    <p className="px-3.5 py-2.5 text-xs text-[#6F6561]">
                      {tr(
                        'No match found. Choose the ward below, or write the area in Full Address.',
                        'মিল পাওয়া যায়নি। নিচ থেকে ওয়ার্ড বেছে নিন, অথবা পূর্ণ ঠিকানার ঘরে এলাকার নাম লিখুন।'
                      )}
                    </p>
                  ) : (
                    areaSearchMatches.map((m, idx) => (
                      <button
                        key={`${m.ward}-${m.areaEn}-${idx}`}
                        type="button"
                        onClick={() => handlePickSearchArea(m)}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-[#FBF4F5] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="text-xs font-medium text-[#231F20] min-w-0 break-words">
                          {bilingual(m.areaEn, m.areaBn)}
                        </span>
                        <span className="text-[0.625rem] font-semibold text-[#B86B77] bg-[#F7ECEE] px-2 py-0.5 rounded-md shrink-0 tabular-nums">
                          {tr(`Ward ${m.ward}`, `ওয়ার্ড ${num(m.ward)}`)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Thana / Zone & Ward */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs font-medium text-[#5A514D] mb-1">
                <span>{tr('Thana', 'থানা')}</span>
                {selectedCityCorpDetail && (
                  <span className="text-[0.625rem] text-[#8E817A] tabular-nums">
                    {num(selectedCityCorpDetail.thanas.length)} {tr('thanas', 'টি থানা')}
                  </span>
                )}
              </label>
              <Select
                value={delivery.thana || ''}
                disabled={!selectedCityCorpDetail}
                onChange={(e) => handleCcThanaSelect(e.target.value)}
                className="bg-white"
              >
                <option value="">{tr('All Thanas / Select Thana', 'সব থানা / থানা বেছে নিন')}</option>
                {selectedCityCorpDetail?.thanas.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </div>

            <div className="min-w-0">
              <label className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs font-medium text-[#5A514D] mb-1">
                <span>{tr('Ward *', 'ওয়ার্ড *')}</span>
                {visibleWards.length > 0 && (
                  <span className="text-[0.625rem] text-[#8E817A] tabular-nums">
                    {num(visibleWards.length)} {tr('wards', 'টি ওয়ার্ড')}
                  </span>
                )}
              </label>
              <Select
                required
                value={selectedWardObj ? String(selectedWardObj.ward) : ''}
                disabled={!selectedCityCorpDetail}
                onChange={(e) => handleCcWardSelect(e.target.value)}
                className="bg-white"
              >
                <option value="">
                  {!selectedCityCorpDetail
                    ? tr('Loading wards…', 'ওয়ার্ড লোড হচ্ছে…')
                    : tr('Select Ward', 'ওয়ার্ড বেছে নিন')}
                </option>
                {visibleWards.map((w) => (
                  <option key={w.ward} value={String(w.ward)}>
                    {w.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Area / Mahalla / Place Name inside selected Ward */}
          <div className="min-w-0">
            <label className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs font-medium text-[#5A514D] mb-1">
              <span>{tr('Area / Place Name *', 'এলাকা / মহল্লা *')}</span>
              {selectedWardObj && (
                <span className="text-[0.625rem] text-[#8E817A] tabular-nums shrink-0">
                  {num(selectedWardObj.areas.length)} {tr('places', 'টি স্থান')}
                </span>
              )}
            </label>
            <Select
              required={!customAreaMode}
              disabled={!selectedWardObj}
              value={
                customAreaMode
                  ? OTHER_AREA_VALUE
                  : selectedWardObj?.areas.some((a) => a[0] === delivery.area)
                  ? delivery.area
                  : ''
              }
              onChange={(e) => handleCcAreaSelect(e.target.value)}
              className="bg-white"
            >
              <option value="">
                {!selectedWardObj
                  ? tr('Select a Ward first', 'প্রথমে ওয়ার্ড বেছে নিন')
                  : tr(
                      `Select Area in Ward ${selectedWardObj.ward}`,
                      `ওয়ার্ড ${num(selectedWardObj.ward)}-এর এলাকা বেছে নিন`
                    )}
              </option>
              {selectedWardObj?.areas.map(([en, bn], idx) => (
                <option key={`${en}-${idx}`} value={en}>
                  {bilingual(en, bn)}
                </option>
              ))}
              {selectedWardObj && (
                <option value={OTHER_AREA_VALUE}>
                  {tr('Other area (write it in Full Address below)', 'অন্য এলাকা (নিচে পূর্ণ ঠিকানায় লিখুন)')}
                </option>
              )}
            </Select>
            {selectedWardObj && (
              <p className="mt-1.5 text-[0.6875rem] text-[#6F6561] leading-snug break-words">
                <span className="font-medium text-[#5A514D]">
                  {tr(`Ward ${selectedWardObj.ward}:`, `ওয়ার্ড ${num(selectedWardObj.ward)}:`)}
                </span>{' '}
                {selectedWardObj.areas
                  .slice(0, 6)
                  .map(([en, bn]) => (bn ? `${en} (${bn})` : en))
                  .join(' · ')}
                {selectedWardObj.areas.length > 6
                  ? tr(
                      ` · ${selectedWardObj.areas.length - 6} more`,
                      ` · আরও ${num(selectedWardObj.areas.length - 6)}টি`
                    )
                  : ''}
              </p>
            )}
          </div>
        </div>
      )}

      {/* UPAZILA / THANA -> UNION -> WARD FLOW */}
      {effectiveAreaType === 'upazila' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 sm:p-4 rounded-xl bg-[#FCF9F6] border border-[#E7DDD5] min-w-0">
          <div className="min-w-0">
            <label className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs font-medium text-[#5A514D] mb-1">
              <span>{tr('Thana / Upazila *', 'থানা / উপজেলা *')}</span>
              {upazilasInDistrict.length > 0 && (
                <span className="text-[0.625rem] text-[#8E817A] tabular-nums shrink-0">
                  {num(upazilasInDistrict.length)}
                </span>
              )}
            </label>
            <Select
              required
              value={selectedUpazila?.id || ''}
              disabled={!selectedDistrict || upazilasInDistrict.length === 0}
              onChange={(e) => handleUpazilaSelect(e.target.value)}
              className="bg-white"
            >
              <option value="">{tr('Select Thana / Upazila', 'থানা / উপজেলা বেছে নিন')}</option>
              {upazilasInDistrict.map((u) => (
                <option key={u.id} value={u.id}>
                  {bilingual(u.name, u.bn)}
                </option>
              ))}
            </Select>
          </div>

          <div className="min-w-0">
            <label className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs font-medium text-[#5A514D] mb-1">
              <span>{tr('Union / Pourashava *', 'ইউনিয়ন / পৌরসভা *')}</span>
              {selectedUpazila && unionsMap && (
                <span className="text-[0.625rem] text-[#8E817A] tabular-nums shrink-0">
                  {num(unionsInUpazila.length)} {tr('unions', 'টি ইউনিয়ন')}
                </span>
              )}
            </label>
            <Select
              required
              value={
                delivery.union && /pourashava$/i.test(delivery.union)
                  ? POURASHAVA_VALUE
                  : delivery.union || ''
              }
              disabled={!selectedUpazila || !unionsMap}
              onChange={(e) => handleUnionSelect(e.target.value)}
              className="bg-white"
            >
              <option value="">
                {!selectedUpazila
                  ? tr('Select Thana first', 'প্রথমে থানা বেছে নিন')
                  : !unionsMap
                  ? tr('Loading unions…', 'ইউনিয়ন লোড হচ্ছে…')
                  : tr('Select Union', 'ইউনিয়ন বেছে নিন')}
              </option>
              {unionsInUpazila.map(([en, bn], idx) => (
                <option key={`${en}-${idx}`} value={en}>
                  {bilingual(en, bn)}
                </option>
              ))}
              {selectedUpazila && (
                <option value={POURASHAVA_VALUE}>
                  {selectedUpazila.name} Pourashava / Municipality (পৌরসভা)
                </option>
              )}
            </Select>
          </div>

          <div className="min-w-0">
            <label className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs font-medium text-[#5A514D] mb-1">
              <span>{tr('Ward *', 'ওয়ার্ড *')}</span>
              <span className="text-[0.625rem] text-[#8E817A] tabular-nums shrink-0">{tr('1–9', '১–৯')}</span>
            </label>
            <Select
              required
              value={delivery.ward || ''}
              disabled={!delivery.union}
              onChange={(e) => onChange({ ward: e.target.value })}
              className="bg-white"
            >
              <option value="">
                {!delivery.union
                  ? tr('Select Union first', 'প্রথমে ইউনিয়ন বেছে নিন')
                  : tr('Select Ward', 'ওয়ার্ড বেছে নিন')}
              </option>
              {UNION_WARD_NUMBERS.map((wNum) => (
                <option key={wNum} value={`Ward ${wNum}`}>
                  Ward {wNum} (ওয়ার্ড {toBnNumber(wNum)})
                </option>
              ))}
            </Select>
            <p className="mt-1 text-[0.625rem] text-[#8E817A] leading-tight break-words">
              {tr(
                'Union wards are numbered 1 to 9. Write the village or para in Full Address.',
                'ইউনিয়নের ওয়ার্ড ১ থেকে ৯ পর্যন্ত। গ্রাম বা পাড়ার নাম পূর্ণ ঠিকানায় লিখুন।'
              )}
            </p>
          </div>
        </div>
      )}

      {/* Exact Location & Postal Code */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
        <div className="sm:col-span-8 min-w-0">
          <label className="block text-xs font-medium text-[#5A514D] mb-1">
            {tr(
              'Full Address (house, road, village, landmark) *',
              'পূর্ণ ঠিকানা (বাসা, রোড, গ্রাম, পরিচিত জায়গা) *'
            )}
          </label>
          <Input
            required
            type="text"
            autoComplete="street-address"
            value={delivery.recipientAddress}
            onChange={(e) => onChange({ recipientAddress: e.target.value })}
            placeholder={
              effectiveAreaType === 'city-corporation'
                ? tr('e.g. House 12, Road 5, Block C, Flat 4B', 'যেমন: বাসা ১২, রোড ৫, ব্লক সি, ফ্ল্যাট ৪বি')
                : tr('e.g. village name, bazar / para, house or landmark', 'যেমন: গ্রামের নাম, বাজার / পাড়া, বাড়ি বা পরিচিত জায়গা')
            }
          />
        </div>
        <div className="sm:col-span-4 min-w-0">
          <label className="block text-xs font-medium text-[#5A514D] mb-1">
            {tr('Postal Code', 'পোস্ট কোড')}{' '}
            <span className="font-normal text-[#8E817A]">
              ({tr('Optional', 'ঐচ্ছিক')})
            </span>
          </label>
          <Input
            type="text"
            inputMode="numeric"
            value={delivery.postalCode}
            onChange={(e) => onChange({ postalCode: e.target.value })}
            placeholder={tr('e.g. 1213', 'যেমন: 1213')}
          />
        </div>
      </div>

      {/* Live Address Preview */}
      {fullPreview && (
        <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-[#FAF6F2] border border-[#E7DDD5] text-xs text-[#5A514D] min-w-0">
          <MapPin className="w-3.5 h-3.5 text-[#B86B77] shrink-0 mt-0.5" />
          <p className="leading-relaxed break-words min-w-0">
            <span className="font-semibold text-[#231F20]">
              {tr('Delivery to: ', 'ডেলিভারি ঠিকানা: ')}
            </span>
            {fullPreview}
          </p>
        </div>
      )}
    </div>
  );
}
