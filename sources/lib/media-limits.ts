import type {MediaAssetKind,MediaLimits} from './media-assets';

/** Name of the setting (in MB) and default value. A PDF or a panorama is read entirely by the site to be checked: keep these two modest. */
const settings:Record<MediaAssetKind,[string,number]>={
 video:['MEDIA_MAX_VIDEO_MB',100],audio:['MEDIA_MAX_AUDIO_MB',50],panorama:['MEDIA_MAX_PANORAMA_MB',30],document:['MEDIA_MAX_PDF_MB',15],
};
export function mediaLimits():MediaLimits{
 return Object.fromEntries(Object.entries(settings).map(([kind,[name,standard]])=>{
  const chosen=Number(process.env[name]);
  return [kind,(chosen>0&&chosen<=2000?chosen:standard)*1_000_000];
 })) as MediaLimits;
}
