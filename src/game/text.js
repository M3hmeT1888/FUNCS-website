// Büyük harfle yazılmış adları cümle düzenine çevirir: "V HARFİ" -> "V harfi" (Türkçe i/İ doğru).
export const sentenceCase = (text) => {
  const lower = String(text).toLocaleLowerCase('tr');
  return lower.charAt(0).toLocaleUpperCase('tr') + lower.slice(1);
};
