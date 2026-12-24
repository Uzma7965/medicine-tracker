import { Platform } from 'react-native';

export async function exportPdf(text: string, name: string) {
  const safe = text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Dose report</title>
    <style>@page{margin:18mm}body{font:14px/1.65 sans-serif;color:#241E42}
    h1{color:#583CC0;font-size:23px;border-bottom:2px solid #E2DFF8}
    pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}</style></head>
    <body><h1>Medicine Time</h1><pre>${safe}</pre></body></html>`;
  if (Platform.OS === 'web') {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';
    document.body.appendChild(frame);
    try {
      const target = frame.contentWindow;
      if (!target) throw Error('Print unavailable');
      target.document.open();
      target.document.write(html);
      target.document.close();
      target.onafterprint = () => frame.remove();
      target.print();
      setTimeout(() => frame.remove(), 120000);
      return 'Choose Save as PDF in the print dialog.';
    } catch (error) { frame.remove(); throw error; }
  }
  const { printToFileAsync } = await import('expo-print');
  const { Directory, File } = await import('expo-file-system');
  const folder = await Directory.pickDirectoryAsync();
  const temp = new File((await printToFileAsync({html})).uri);
  try {
    const file = folder.createFile(name, 'application/pdf');
    await file.write(await temp.bytes());
    return 'Saved ' + file.name + ' in the selected folder.';
  } finally { if (temp.exists) temp.delete(); }
}
