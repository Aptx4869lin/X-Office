import type { Lang } from '@genoffice/i18n'
import './delete-scope.css'

/** What Home says about deleting only files kept in a sidebar folder. */
const TEXTS: Record<Lang, { note: string; kept: string }> = {
  zh: { note: '只能删除侧边栏文件夹里的文件', kept: '另外 {n} 个文件不在侧边栏文件夹里，会保留。' },
  'zh-TW': {
    note: '只能刪除側邊欄資料夾裡的檔案',
    kept: '另外 {n} 個檔案不在側邊欄資料夾裡，會保留。',
  },
  en: {
    note: 'Only files in sidebar folders can be deleted',
    kept: 'Not in a sidebar folder, will be kept: {n}',
  },
  ja: {
    note: '削除できるのはサイドバーのフォルダー内のファイルだけです',
    kept: 'サイドバーのフォルダー外のため残すファイル：{n} 件',
  },
  ko: {
    note: '사이드바 폴더에 있는 파일만 삭제할 수 있습니다',
    kept: '사이드바 폴더 밖에 있어 유지되는 파일: {n}개',
  },
  fr: {
    note: 'Seuls les fichiers des dossiers de la barre latérale peuvent être supprimés',
    kept: 'Hors des dossiers de la barre latérale, conservés : {n}',
  },
  de: {
    note: 'Nur Dateien in Ordnern der Seitenleiste können gelöscht werden',
    kept: 'Nicht in einem Ordner der Seitenleiste, bleiben erhalten: {n}',
  },
  es: {
    note: 'Solo se pueden eliminar archivos de las carpetas de la barra lateral',
    kept: 'Fuera de las carpetas de la barra lateral, se conservan: {n}',
  },
  pt: {
    note: 'Só é possível excluir arquivos das pastas da barra lateral',
    kept: 'Fora das pastas da barra lateral, serão mantidos: {n}',
  },
  it: {
    note: 'Si possono eliminare solo i file nelle cartelle della barra laterale',
    kept: 'Fuori dalle cartelle della barra laterale, verranno conservati: {n}',
  },
  nl: {
    note: 'Alleen bestanden in mappen in de zijbalk kunnen worden verwijderd',
    kept: 'Niet in een map in de zijbalk, blijven behouden: {n}',
  },
  pl: {
    note: 'Można usuwać tylko pliki z folderów na pasku bocznym',
    kept: 'Poza folderami na pasku bocznym, zostaną zachowane: {n}',
  },
  cs: {
    note: 'Odstranit lze jen soubory ve složkách na postranním panelu',
    kept: 'Mimo složky na postranním panelu, zůstanou zachovány: {n}',
  },
  hu: {
    note: 'Csak az oldalsáv mappáiban lévő fájlok törölhetők',
    kept: 'Nem az oldalsáv mappáiban van, megmarad: {n}',
  },
  ru: {
    note: 'Удалить можно только файлы из папок на боковой панели',
    kept: 'Не в папках боковой панели, будут сохранены: {n}',
  },
  tr: {
    note: 'Yalnızca kenar çubuğu klasörlerindeki dosyalar silinebilir',
    kept: 'Kenar çubuğu klasörlerinde olmadığı için korunacak: {n}',
  },
  vi: {
    note: 'Chỉ có thể xóa tệp trong các thư mục ở thanh bên',
    kept: 'Không nằm trong thư mục ở thanh bên, sẽ được giữ lại: {n}',
  },
  id: {
    note: 'Hanya file di folder bilah samping yang dapat dihapus',
    kept: 'Tidak ada di folder bilah samping, akan dipertahankan: {n}',
  },
  ms: {
    note: 'Hanya fail dalam folder bar sisi boleh dipadam',
    kept: 'Tiada dalam folder bar sisi, akan dikekalkan: {n}',
  },
  th: {
    note: 'ลบได้เฉพาะไฟล์ในโฟลเดอร์ที่แถบด้านข้าง',
    kept: 'ไม่อยู่ในโฟลเดอร์ที่แถบด้านข้าง จะเก็บไว้: {n}',
  },
  ar: {
    note: 'يمكن حذف الملفات الموجودة في مجلدات الشريط الجانبي فقط',
    kept: 'ليست في مجلدات الشريط الجانبي وسيُحتفظ بها: {n}',
  },
  he: {
    note: 'אפשר למחוק רק קבצים שבתיקיות בסרגל הצד',
    kept: 'לא בתיקיות בסרגל הצד, יישמרו: {n}',
  },
  hi: {
    note: 'केवल साइडबार के फ़ोल्डरों की फ़ाइलें हटाई जा सकती हैं',
    kept: 'साइडबार के फ़ोल्डरों में नहीं हैं, रखी जाएँगी: {n}',
  },
}

/** The selection bar's delete: takes the files it may, and says so when that is not all. */
export function DeleteSelected({
  label,
  lang,
  selected,
  deletable,
  onDelete,
}: {
  label: string
  lang: Lang
  selected: readonly string[]
  deletable: (path: string) => boolean
  onDelete: (paths: string[]) => void
}) {
  const paths = selected.filter(deletable)
  const all = paths.length === selected.length
  return (
    <>
      <button
        className="selection-action danger"
        disabled={paths.length === 0}
        onClick={() => onDelete(paths)}
      >
        {all ? label : `${label} (${paths.length})`}
      </button>
      {!all && <span className="delete-scope-note">{TEXTS[lang].note}</span>}
    </>
  )
}

/** In the confirmation: how many of the selected files stay. */
export function DeleteKept({ lang, count }: { lang: Lang; count: number }) {
  if (count === 0) return null
  return <p className="delete-scope-kept">{TEXTS[lang].kept.replace('{n}', String(count))}</p>
}
