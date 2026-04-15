import React, { useState } from 'react';
import {
  FileCheck,
  Printer,
  Info,
  ChevronDown,
  FileText,
  File,
  Layers,
  Layout,
  Maximize,
  Grid,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  X,
  FileEdit
} from 'lucide-react';
import placerSeal from '../../assets/placer-seal.png';
import { formatWithCommas, sanitizeCurrencyInput } from '../utils/currencyInput';

interface Props {
  isDark: boolean;
}

export function CertificationOfPosting({ isDark }: Props) {
  const [zoom, setZoom] = useState(1);
  const [showMakeModal, setShowMakeModal] = useState(false);
  const [docData, setDocData] = useState({
    quotationFor: 'PAYMENT OF TOKEN',
    amount: '21,294.00',
    date: 'MARCH 02, 2026',
    biddingDate: 'MARCH 09, 2026'
  });
  const card = isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200 shadow-sm';
  const text = isDark ? 'text-gray-100' : 'text-gray-800';
  const subtext = isDark ? 'text-gray-400' : 'text-gray-500';
  const inputClass = isDark
    ? 'bg-gray-800 border-gray-600 text-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500'
    : 'bg-white border-gray-300 text-gray-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500';
  
  const headerText = isDark ? 'text-blue-400' : 'text-blue-600';
  const linkText = isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-700';

  const DropdownButton = ({ icon: Icon, title, subtitle }: { icon?: any, title: string, subtitle?: string }) => (
    <button className={`w-full flex items-center gap-3 p-2.5 rounded border text-left transition-colors ${
      isDark ? 'bg-gray-800 border-gray-600 hover:bg-gray-700 text-gray-200' : 'bg-white border-gray-300 hover:bg-gray-50 text-gray-800'
    }`}>
      {Icon && <Icon className={`w-5 h-5 flex-shrink-0 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} strokeWidth={1.5} />}
      <div className="flex-1 min-w-0">
        <div className="text-[13px] leading-tight truncate">{title}</div>
        {subtitle && <div className={`text-[11px] mt-0.5 truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{subtitle}</div>}
      </div>
      <ChevronDown className={`w-4 h-4 flex-shrink-0 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
    </button>
  );

  return (
    <div className="w-full h-full flex flex-col print:block print:h-auto print:overflow-visible">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3 print:hidden">
        <div>
          <h2 className={`text-2xl ${text}`} style={{ fontWeight: 700 }}>Certification of Posting</h2>
          <p className={`text-sm ${subtext}`}>Manage and generate certifications of posting</p>
        </div>
        <button
          onClick={() => setShowMakeModal(true)}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-white text-[13px] transition-transform hover:scale-[1.03] active:scale-95 shadow-lg"
          style={{ fontWeight: 600, background: 'linear-gradient(135deg, #3b82f6, #2563eb)' }}
        >
          <FileEdit className="w-4 h-4" /> Make
        </button>
      </div>

      <div className={`rounded-2xl border flex flex-1 overflow-hidden ${card} print:border-none print:shadow-none print:bg-transparent print:overflow-visible print:block print:rounded-none`}>
        {/* Left Panel - Print Settings */}
        <div className={`w-[340px] flex-shrink-0 border-r flex flex-col overflow-y-auto ${isDark ? 'border-gray-700 bg-gray-900/50' : 'border-gray-200 bg-gray-50/50'} print:hidden`}>
          <div className="p-6">
            <div className="flex items-start gap-6 mb-8">
              <button onClick={() => window.print()} className={`w-[84px] h-[92px] flex flex-col items-center justify-center gap-2 rounded border transition-colors ${
                isDark ? 'bg-gray-800 border-gray-600 hover:bg-gray-700' : 'bg-white border-gray-300 hover:bg-gray-50 shadow-sm'
              }`}>
                <Printer className={`w-8 h-8 ${text}`} strokeWidth={1.5} />
                <span className={`text-sm ${text}`} style={{ fontWeight: 500 }}>Print</span>
              </button>

            </div>

            {/* Printer Section */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className={`text-xl font-light ${headerText}`}>Printer</h3>
                <button><Info className={`w-4 h-4 ${headerText} opacity-70 hover:opacity-100`} /></button>
              </div>
              
              <button onClick={() => window.print()} className={`w-full flex items-center gap-3 p-2.5 rounded border text-left transition-colors mb-1.5 cursor-pointer ${
                isDark ? 'bg-gray-800 border-gray-600 hover:bg-gray-700 text-gray-200' : 'bg-white border-gray-300 hover:bg-gray-50 text-gray-800'
              }`}>
                <div className="relative flex-shrink-0">
                  <Printer className={`w-6 h-6 ${isDark ? 'text-gray-300' : 'text-gray-600'}`} strokeWidth={1.5} />
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-500 absolute -bottom-1 -right-1 bg-white dark:bg-gray-800 rounded-full" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] leading-tight truncate">Select Printer...</div>
                  <div className={`text-[11px] mt-0.5 truncate ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Click to see available printers</div>
                </div>
                <ChevronDown className={`w-4 h-4 flex-shrink-0 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
              </button>
              
              <div className="flex justify-end">
                <button className={`text-xs hover:underline ${linkText}`}>Printer Properties</button>
              </div>
            </div>

            {/* Settings Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className={`text-xl font-light ${headerText}`}>Settings</h3>
              </div>
              
              <div className="space-y-2.5">
                <DropdownButton 
                  icon={FileText} 
                  title="Print All Pages" 
                  subtitle="The whole thing" 
                />
                

                
                <DropdownButton 
                  icon={Layout} 
                  title="Portrait Orientation" 
                />
                
                <DropdownButton 
                  icon={Maximize} 
                  title="A4 (210 x 297 mm)" 
                  subtitle='8.27" x 11.69"' 
                />
                
                <DropdownButton 
                  icon={Grid} 
                  title="Custom Margins" 
                />
                

              </div>
              

            </div>
            
          </div>
        </div>

        {/* Right Panel - Document Preview / Main content */}
        <div className={`flex-1 overflow-auto relative flex items-start justify-center p-8 ${isDark ? 'bg-gray-900/50 shadow-inner' : 'bg-gray-100/80 shadow-inner'} print:p-0 print:overflow-visible print:bg-transparent print:shadow-none print:block`} style={{ minHeight: 0 }}>
          {/* Zoom controls */}
          <div className="absolute top-4 right-4 flex items-center bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-1 z-10 print:hidden">
            <button onClick={() => setZoom(z => Math.max(0.5, z - 0.1))} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors text-gray-600 dark:text-gray-300">
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-medium px-2 text-gray-700 dark:text-gray-200 min-w-[3rem] text-center">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom(z => Math.min(2, z + 0.1))} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors text-gray-600 dark:text-gray-300">
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          {/* Document Wrapper - centers the scaled document */}
          <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top center', transition: 'transform 0.2s ease-in-out' }} className="flex-shrink-0 origin-top print:hidden">
            {/* The Document Page (A4 Paper) */}
            <div className={`shadow-xl flex flex-col transition-colors border bg-white border-transparent text-black`} style={{ width: '210mm', minHeight: '297mm', padding: '1in' }}>
              
              <div className="flex items-center gap-4 mb-20">
                <img src={placerSeal} alt="Seal of Placer" className="w-[100px] h-[100px] object-contain ml-6" />
                <div className="text-center flex-1 pr-32" style={{ fontFamily: 'Arial, sans-serif' }}>
                  <p className="text-[15px] leading-tight tracking-wide">Republic of the Philippines</p>
                  <p className="text-[15px] leading-tight tracking-wide">Province of Surigao del Norte</p>
                  <p className="text-[15px] leading-tight tracking-wide">Municipality of Placer</p>
                </div>
              </div>

              <div className="text-center mb-10">
                <h2 className="text-[20px] font-bold" style={{ fontFamily: 'Arial, sans-serif', letterSpacing: '0.02em' }}>CERTIFICATION OF POSTING</h2>
              </div>

              <div className="text-justify leading-[2]" style={{ fontFamily: 'Arial, sans-serif', fontSize: '15px' }}>
                <p style={{ textIndent: '3.5rem' }}>
                  This is to certify that the <span className="font-bold">BIDS AND AWARDS COMMITTEE</span> secretariat posted the <span className="font-bold">REQUEST FOR QUOTATION</span> for the <span className="underline font-bold uppercase" style={{ textUnderlineOffset: '2px' }}>{docData.quotationFor || 'PAYMENT OF TOKEN'}</span> amount <span className="underline font-bold" style={{ textUnderlineOffset: '2px' }}>P {docData.amount || '21,294.00'}</span> was posted in three (3) conspicuous places at the Municipal Building premises, Placer, Surigao del Norte on <span className="underline font-bold uppercase" style={{ textUnderlineOffset: '2px' }}>{docData.date || 'MARCH 02, 2026'}</span> and the Opening of Quotation/Bidding was Scheduled <span className="underline font-bold uppercase" style={{ textUnderlineOffset: '2px' }}>{docData.biddingDate || 'MARCH 09, 2026'}</span> AT 11:00 A.M. at the BAC Office, Placer, Surigao del Norte.
                </p>
              </div>

              <div className="mt-28 flex justify-end" style={{ fontFamily: 'Arial, sans-serif', fontSize: '15px' }}>
                <div className="text-center mr-8">
                  <p className="font-bold underline" style={{ textUnderlineOffset: '2px', letterSpacing: '0.04em' }}>LEMAR D. ARGUELLES</p>
                  <p className="mt-1">BAC Secretariat</p>
                </div>
              </div>

            </div>
          </div>

          <div className="hidden print:block origin-top">
            <div className={`flex flex-col text-black print:w-full print:h-auto print:border-none print:shadow-none print:p-0 print:m-0`} style={{ width: '210mm', minHeight: '297mm', padding: '1in' }}>
              
              <div className="flex items-center gap-4 mb-20">
                <img src={placerSeal} alt="Seal of Placer" className="w-[100px] h-[100px] object-contain ml-6" />
                <div className="text-center flex-1 pr-32" style={{ fontFamily: 'Arial, sans-serif' }}>
                  <p className="text-[15px] leading-tight tracking-wide">Republic of the Philippines</p>
                  <p className="text-[15px] leading-tight tracking-wide">Province of Surigao del Norte</p>
                  <p className="text-[15px] leading-tight tracking-wide">Municipality of Placer</p>
                </div>
              </div>

              <div className="text-center mb-10">
                <h2 className="text-[20px] font-bold" style={{ fontFamily: 'Arial, sans-serif', letterSpacing: '0.02em' }}>CERTIFICATION OF POSTING</h2>
              </div>

              <div className="text-justify leading-[2]" style={{ fontFamily: 'Arial, sans-serif', fontSize: '15px' }}>
                <p style={{ textIndent: '3.5rem' }}>
                  This is to certify that the <span className="font-bold">BIDS AND AWARDS COMMITTEE</span> secretariat posted the <span className="font-bold">REQUEST FOR QUOTATION</span> for the <span className="underline font-bold uppercase" style={{ textUnderlineOffset: '2px' }}>{docData.quotationFor || 'PAYMENT OF TOKEN'}</span> amount <span className="underline font-bold" style={{ textUnderlineOffset: '2px' }}>P {docData.amount || '21,294.00'}</span> was posted in three (3) conspicuous places at the Municipal Building premises, Placer, Surigao del Norte on <span className="underline font-bold uppercase" style={{ textUnderlineOffset: '2px' }}>{docData.date || 'MARCH 02, 2026'}</span> and the Opening of Quotation/Bidding was Scheduled <span className="underline font-bold uppercase" style={{ textUnderlineOffset: '2px' }}>{docData.biddingDate || 'MARCH 09, 2026'}</span> AT 11:00 A.M. at the BAC Office, Placer, Surigao del Norte.
                </p>
              </div>

              <div className="mt-28 flex justify-end" style={{ fontFamily: 'Arial, sans-serif', fontSize: '15px' }}>
                <div className="text-center mr-8">
                  <p className="font-bold underline" style={{ textUnderlineOffset: '2px', letterSpacing: '0.04em' }}>LEMAR D. ARGUELLES</p>
                  <p className="mt-1">BAC Secretariat</p>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>

      {showMakeModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className={`w-full max-w-md rounded-2xl border p-6 flex flex-col shadow-2xl backdrop-blur-2xl backdrop-saturate-150 ${isDark ? 'bg-gray-900/40 border-gray-700/50' : 'bg-white/40 border-white/50'}`}>
            <div className="flex justify-between items-center mb-6">
              <h3 className={`text-lg font-bold ${text}`}>Make Entry</h3>
              <button onClick={() => setShowMakeModal(false)} className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}>
                <X className="w-5 h-5"/>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className={`block text-[13px] mb-1.5 font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Request for Quotation</label>
                <input 
                  type="text" 
                  value={docData.quotationFor}
                  onChange={e => setDocData(d => ({ ...d, quotationFor: e.target.value }))}
                  className={`w-full px-3 py-2 text-sm rounded-lg outline-none transition-colors border ${inputClass}`}
                />
              </div>
              <div>
                <label className={`block text-[13px] mb-1.5 font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Amount</label>
                <input 
                  type="text" 
                  value={formatWithCommas(docData.amount)}
                  onChange={e => {
                    const raw = sanitizeCurrencyInput(e.target.value);
                    setDocData(d => ({ ...d, amount: raw }));
                  }}
                  onBlur={() => {
                    if (docData.amount && !docData.amount.includes('.')) {
                      setDocData(d => ({ ...d, amount: d.amount + '.00' }));
                    } else if (docData.amount && docData.amount.includes('.')) {
                      const parts = docData.amount.split('.');
                      if (parts.length > 1 && parts[1].length === 1) {
                         setDocData(d => ({ ...d, amount: docData.amount + '0' }));
                      }
                    }
                  }}
                  className={`w-full px-3 py-2 text-sm rounded-lg outline-none transition-colors border ${inputClass}`}
                />
              </div>
              <div>
                <label className={`block text-[13px] mb-1.5 font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Date</label>
                <input 
                  type="text" 
                  value={docData.date}
                  onChange={e => setDocData(d => ({ ...d, date: e.target.value }))}
                  className={`w-full px-3 py-2 text-sm rounded-lg outline-none transition-colors border ${inputClass}`}
                />
              </div>
              <div>
                <label className={`block text-[13px] mb-1.5 font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Bidding Scheduled</label>
                <input 
                  type="text" 
                  value={docData.biddingDate}
                  onChange={e => setDocData(d => ({ ...d, biddingDate: e.target.value }))}
                  className={`w-full px-3 py-2 text-sm rounded-lg outline-none transition-colors border ${inputClass}`}
                />
              </div>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <button 
                onClick={() => setShowMakeModal(false)}
                className={`px-4 py-2 text-sm font-semibold rounded-lg border transition-colors ${isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
              >
                Cancel
              </button>
              <button 
                onClick={() => setShowMakeModal(false)}
                className="px-4 py-2 text-sm font-semibold rounded-lg text-white transition-opacity hover:opacity-90 shadow-md"
                style={{ background: 'linear-gradient(135deg, #3b82f6, #2563eb)' }}
              >
                Apply Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
