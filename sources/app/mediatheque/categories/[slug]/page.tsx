import {TermPage,termMetadata,type TermPageProps} from '../../term-page';

export const dynamic='force-dynamic';
export function generateMetadata(props:TermPageProps){return termMetadata('rubrique',props)}
export default function Page(props:TermPageProps){return TermPage('rubrique',props)}
