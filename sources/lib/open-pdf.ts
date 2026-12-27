/** PDF.js weighs more than the rest of a page: it is only downloaded when a document is opened. */
export async function openPdf(data:Uint8Array){
 // The version for older browsers, still common on phones.
 const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
 pdfjs.GlobalWorkerOptions.workerSrc=new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs',import.meta.url).toString();
 return {pdfjs,task:pdfjs.getDocument({data,enableXfa:false,standardFontDataUrl:'/pdfjs/standard_fonts/',wasmUrl:'/pdfjs/wasm/'})};
}
