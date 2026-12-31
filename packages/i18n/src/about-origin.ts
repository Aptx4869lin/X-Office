import type { Lang } from './index'

/** The line in Settings › About that names the project this app is built on. */
export interface AboutOriginStrings {
  label: string
  text: string
}

const UPSTREAM_NAME = 'GenOffice' // brand:keep

const ABOUT_ORIGIN_STRINGS: Record<Lang, AboutOriginStrings> = {
  zh: {
    label: '来源',
    text: '基于开源项目 {name} {version}（Apache 2.0 许可证）',
  },
  en: {
    label: 'Origin',
    text: 'Based on the open-source project {name} {version} (Apache License 2.0)',
  },
  ja: {
    label: 'ベース',
    text: 'オープンソースプロジェクト {name} {version} に基づいています（Apache License 2.0）',
  },
  ko: {
    label: '출처',
    text: '오픈 소스 프로젝트 {name} {version} 기반(Apache License 2.0)',
  },
  fr: {
    label: 'Origine',
    text: 'Basé sur le projet open source {name} {version} (licence Apache 2.0)',
  },
  de: {
    label: 'Ursprung',
    text: 'Basiert auf dem Open-Source-Projekt {name} {version} (Apache-Lizenz 2.0)',
  },
  es: {
    label: 'Origen',
    text: 'Basado en el proyecto de código abierto {name} {version} (licencia Apache 2.0)',
  },
  th: {
    label: 'ที่มา',
    text: 'พัฒนาจากโครงการโอเพนซอร์ส {name} {version} (Apache License 2.0)',
  },
  id: {
    label: 'Asal',
    text: 'Berdasarkan proyek sumber terbuka {name} {version} (Lisensi Apache 2.0)',
  },
  ru: {
    label: 'Основа',
    text: 'На основе открытого проекта {name} {version} (лицензия Apache 2.0)',
  },
  ar: {
    label: 'المصدر',
    text: 'مبني على المشروع مفتوح المصدر {name} {version} (رخصة Apache 2.0)',
  },
  pt: {
    label: 'Origem',
    text: 'Baseado no projeto de código aberto {name} {version} (Licença Apache 2.0)',
  },
  it: {
    label: 'Origine',
    text: 'Basato sul progetto open source {name} {version} (licenza Apache 2.0)',
  },
  pl: {
    label: 'Pochodzenie',
    text: 'Na podstawie projektu open source {name} {version} (licencja Apache 2.0)',
  },
  cs: {
    label: 'Původ',
    text: 'Založeno na open source projektu {name} {version} (licence Apache 2.0)',
  },
  nl: {
    label: 'Oorsprong',
    text: 'Gebaseerd op het opensourceproject {name} {version} (Apache-licentie 2.0)',
  },
  ms: {
    label: 'Asal',
    text: 'Berdasarkan projek sumber terbuka {name} {version} (Lesen Apache 2.0)',
  },
  he: {
    label: 'מקור',
    text: 'מבוסס על פרויקט הקוד הפתוח {name} {version} (רישיון Apache 2.0)',
  },
  hi: {
    label: 'आधार',
    text: 'ओपन सोर्स प्रोजेक्ट {name} {version} पर आधारित (Apache License 2.0)',
  },
  'zh-TW': {
    label: '來源',
    text: '基於開源專案 {name} {version}（Apache 2.0 授權）',
  },
  vi: {
    label: 'Nguồn gốc',
    text: 'Dựa trên dự án mã nguồn mở {name} {version} (Giấy phép Apache 2.0)',
  },
  tr: {
    label: 'Köken',
    text: 'Açık kaynaklı {name} {version} projesine dayanır (Apache Lisansı 2.0)',
  },
  hu: {
    label: 'Eredet',
    text: 'A nyílt forráskódú {name} {version} projekten alapul (Apache License 2.0)',
  },
}

export function aboutOrigin(lang: string, version: string): AboutOriginStrings {
  const { label, text } =
    (ABOUT_ORIGIN_STRINGS as Record<string, AboutOriginStrings>)[lang] ?? ABOUT_ORIGIN_STRINGS.en
  return { label, text: text.replace('{name}', UPSTREAM_NAME).replace('{version}', version) }
}
