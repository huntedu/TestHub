// src/pages/testinfo/TestApplicationsPage.tsx
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import TestInfoNavbar from '@/components/testinfo/TestInfoNavbar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import TextButton from '@/components/common/TextButton';
import { Copy, ChevronDown, AlertTriangle, Info } from 'lucide-react';

import { getUserAnnouncements, type UserAnnouncement } from '@/api/auth';

import { FilterBar, type FilterConfig } from '@/components/common/FilterBar';

import {
  DoneStateTag,
  BeforeStateTag,
  FailStateTag,
} from '@/components/common/StateTag';

import chrome from '@/assets/guide/chrome.png';
import secret from '@/assets/guide/secret.png';
import screenshare from '@/assets/guide/screenshare.png';
import review from '@/assets/guide/review.png';

type StatusView = 'done' | 'before' | 'fail';

type Row = {
  id: number;
  title: string;
  period: string;
  status: StatusView;
  link: string;
  secretKey: string;
};

export default function UserApplications() {
  const [expandedRowId, setExpandedRowId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [announces, setAnnounces] = useState<UserAnnouncement[]>([]);
  const [filters, setFilters] = useState<Record<string, string>>({
    status: 'all',
  });

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const list = await getUserAnnouncements();
        setAnnounces(list);
      } catch {
        toast.error('신청 내역을 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const rows = useMemo<Row[]>(
    () =>
      announces.map((a) => {
        const start = new Date(a.createdAt);
        const end = new Date(a.testEndDate);

        const fmt = (d: Date) =>
          `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(
            2,
            '0',
          )}.${String(d.getDate()).padStart(2, '0')} ${String(
            d.getHours(),
          ).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

        const period = `${fmt(start)} - ${fmt(end)}`;
        const status: StatusView =
          a.userAnnouncementState === 'COMPLETED'
            ? 'done'
            : a.userAnnouncementState === 'IN_PROGRESS'
            ? 'before'
            : 'fail';

        return {
          id: a.announcementId,
          title: a.title,
          period,
          status,
          link: a.testLink,
          secretKey: a.testSecretKey,
        };
      }),
    [announces],
  );

  const filterConfigs = useMemo<FilterConfig[]>(
    () => [
      {
        id: 'status',
        type: 'select',
        defaultValue: 'all',
        items: [
          { label: '전체', value: 'all' },
          { label: '완료', value: 'done' },
          { label: '진행 전', value: 'before' },
          { label: '실패', value: 'fail' },
        ],
      },
    ],
    [],
  );

  const filteredRows = useMemo<Row[]>(() => {
    if (filters.status === 'all') return rows;
    return rows.filter(
      (r) => r.status === (filters.status as StatusView),
    );
  }, [rows, filters]);

  const handleToggleRow = (id: number) => {
    setExpandedRowId((prev) => (prev === id ? null : id));
  };

  const handleCopyLink = (link: string) => {
    navigator.clipboard.writeText(link);
    toast.success('링크가 복사되었습니다.');
  };

  const handleCopySecretKey = (secretKey: string) => {
    navigator.clipboard.writeText(secretKey);
    toast.success('시크릿키가 복사되었습니다.');
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <TestInfoNavbar />

      <main className="flex-1 flex flex-col items-center px-[60px] py-[40px]">
        <div className="w-full max-w-[880px]">
          <div className="mb-[16px] flex items-center">
            <h1 className="text-title font-semibold text-gray-900">
              테스트 신청 내역
            </h1>
            <div className="ml-auto">
              <FilterBar configs={filterConfigs} onChange={setFilters} />
            </div>
          </div>

          <div className="border border-gray-300 rounded-[10px] bg-white shadow-sm overflow-hidden">
            <table className="w-full border-collapse">
              <thead className="bg-gray-100 border-b border-gray-300">
                <tr className="text-gray-900 font-semibold text-[15px]">
                  <Th>테스트 제목</Th>
                  <Th>테스트 기간</Th>
                  <Th>상태</Th>
                  <Th className="w-[120px] text-center" />
                </tr>
              </thead>

              <tbody>
                {filteredRows.map((it, idx) => (
                  <FragmentRow
                    key={it.id}
                    idx={idx}
                    total={filteredRows.length}
                    row={it}
                    expanded={expandedRowId === it.id}
                    onToggle={() => handleToggleRow(it.id)}
                    onCopyLink={() => handleCopyLink(it.link)}
                    onCopySecretKey={() => handleCopySecretKey(it.secretKey)}
                  />
                ))}

                {!loading && filteredRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-[16px] py-[24px] text-center text-gray-600"
                    >
                      신청 내역이 없습니다.
                    </td>
                  </tr>
                )}

                {loading && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-[16px] py-[24px] text-center text-gray-600"
                    >
                      불러오는 중...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

/* ---------------------- 테이블 셀 ---------------------- */
function Th({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <th className={`text-left px-[16px] py-[12px] ${className ?? ''}`}>
      {children}
    </th>
  );
}

function Td({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <td className={`px-[16px] py-[12px] ${className ?? ''}`}>{children}</td>
  );
}

/* ----------------------  FragmentRow  ---------------------- */
function FragmentRow({
  idx,
  total,
  row,
  expanded,
  onToggle,
  onCopyLink,
  onCopySecretKey,
}: {
  idx: number;
  total: number;
  row: Row;
  expanded: boolean;
  onToggle: () => void;
  onCopyLink: () => void;
  onCopySecretKey: () => void;
}) {
  const [openSection, setOpenSection] = useState<number | null>(null);

  const toggleSection = (id: number) => {
    setOpenSection((prev) => (prev === id ? null : id));
  };

  return (
    <>
      {/* 기본행 */}
      <tr
        className={`text-body text-gray-900 ${
          idx !== total - 1 ? 'border-b border-gray-300' : ''
        } hover:bg-gray-50`}
      >
        <Td>{row.title}</Td>
        <Td>{row.period}</Td>
        <Td>
          {row.status === 'done' ? (
            <DoneStateTag />
          ) : row.status === 'before' ? (
            <BeforeStateTag />
          ) : row.status === 'fail' ? (
            <FailStateTag />
          ) : (
            <BeforeStateTag />
          )}
        </Td>
        <Td>
          <div className="flex justify-end pr-[8px]">
            <TextButton label="상세보기" variant="primary" onClick={onToggle} />
          </div>
        </Td>
      </tr>

      {/* 상세 행 */}
      {expanded && (
        <tr>
          <td
            colSpan={4}
            className="bg-gray-50 px-[24px] py-[20px] border-b border-gray-300"
          >
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-2">
                <Info className="w-6 h-6 text-orange-500" />
                테스트 참여방법
              </h3>

              {/* ----------------------------- 1. 테스트 링크 ----------------------------- */}
              <AccordionSection
                id={1}
                openSection={openSection}
                toggleSection={toggleSection}
                title="1. 테스트 링크 접속"
              >
                <p className="text-gray-700 mb-3">
                  아래 이동하기 버튼을 통해 테스트를 진행할 서비스에
                  접속해주세요.
                </p>
                <div className="flex items-center gap-3">
                  <Input
                    readOnly
                    value={row.link}
                    className="border border-gray-300 bg-white text-blue-700 text-[14px] flex-1"
                  />
                  <Button
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(row.link, '_blank');
                    }}
                    className="bg-[#4461EB] hover:bg-[#3a54c8] text-white text-[13px] rounded-[6px] px-[14px] py-[8px]"
                  >
                    이동하기
                  </Button>
                  <Button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCopyLink();
                    }}
                    className="bg-[#4461EB] hover:bg-[#3a54c8] text-white text-[13px] rounded-[6px] px-[14px] py-[8px] flex items-center gap-[4px]"
                  >
                    <Copy className="w-[14px] h-[14px]" /> 복사하기
                  </Button>
                </div>
              </AccordionSection>

              {/* ----------------------------- 2. 확장프로그램 ----------------------------- */}
              <AccordionSection
                id={2}
                openSection={openSection}
                toggleSection={toggleSection}
                title="2. 확장 프로그램 설치하기"
              >
                <div className="flex items-center justify-between">
                  <p className="font-medium text-gray-800">
                    Testhub 확장 프로그램 다운로드
                  </p>

                  <a
                    href="https://chromewebstore.google.com/detail/testhub/mnnkifbeepcfooohbfocpdcdenpmgklc"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <button className="bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2 px-4 rounded-md text-sm">
                      설치하기
                    </button>
                  </a>
                </div>

                <p className="text-gray-700 mb-2 mt-2">
                  설치 후 테스트하는 서비스 페이지에서 확장 프로그램을 켜주세요.
                </p>
                <p className="text-gray-700 mb-2">
                  크롬 브라우저 오른쪽 상단 &apos;퍼즐&apos; 아이콘에서
                  TestHub 설치 여부를 확인할 수 있어요.
                </p>
                <p className="text-gray-700 mb-3">
                  설치가 완료되면, 퍼즐 아이콘 → TestHub를 클릭해 확장
                  프로그램을 활성화해주세요.
                </p>

                <div className="flex justify-center mt-3">
                  <img
                    src={chrome}
                    alt="확장 프로그램 설치 예시"
                    className="max-w-[80%] rounded-md shadow-md object-contain"
                  />
                </div>
              </AccordionSection>

              {/* ----------------------------- 3. 시크릿키 ----------------------------- */}
              <AccordionSection
                id={3}
                openSection={openSection}
                toggleSection={toggleSection}
                title="3. 시크릿 키 입력하기"
              >
                <p className="text-gray-700 mb-2">
                  아래 발급 받은 시크릿 키를 복사 후, 확장프로그램 로그인 시
                  입력해주세요.
                </p>
                <p className="text-gray-700 mb-3">
                  시크릿 키를 정확히 입력해야 테스트를 진행할 수 있습니다.
                </p>
                <p className="text-gray-700 text-sm">시크릿키</p>
                <div className="flex items-center gap-3">
                  <Input
                    readOnly
                    value={row.secretKey}
                    className="border border-gray-300 bg-white text-blue-700 text-[14px] flex-1"
                  />
                  <Button
                    onClick={onCopySecretKey}
                    className="bg-[#4461EB] hover:bg-[#3a54c8] text-white text-[13px] rounded-[6px] px-[14px] py-[8px] flex items-center gap-[4px]"
                  >
                    <Copy className="w-[14px] h-[14px]" /> 복사하기
                  </Button>
                </div>
                <div className="flex justify-center mt-3">
                  <img
                    src={secret}
                    alt="시크릿키 입력"
                    className="max-w-[80%] rounded-md shadow-md object-contain"
                  />
                </div>
              </AccordionSection>

              {/* ----------------------------- 4. 화면 공유 ----------------------------- */}
              <AccordionSection
                id={4}
                openSection={openSection}
                toggleSection={toggleSection}
                title="4. 화면 공유 및 에러 기록"
              >
                <p className="text-gray-700 mb-3">
                  화면 공유를 반드시 허용하고, 오류 화면을 캡처하며 기록해
                  주세요.
                </p>
                <p className="text-gray-700 mb-3">
                  화면 공유를 허용해야 오류 캡처 및 기록이 정상적으로
                  저장됩니다.
                </p>
                <div className="flex justify-center mt-3">
                  <img
                    src={screenshare}
                    alt="화면공유"
                    className="max-w-[80%] rounded-md shadow-md object-contain"
                  />
                </div>
              </AccordionSection>

              {/* ----------------------------- 5. 총평 ----------------------------- */}
              <AccordionSection
                id={5}
                openSection={openSection}
                toggleSection={toggleSection}
                title="5. 서비스 총평 남기기"
              >
                <p className="text-gray-700 mb-2">
                  에러 기록을 마친 뒤, 마지막으로 서비스 총평을 남겨주세요.
                </p>
                <p className="text-gray-700 mb-3">
                  총평 제출 후 테스트가 최종 완료됩니다.
                </p>
                <div className="flex justify-center mt-3">
                  <img
                    src={review}
                    alt="서비스 총평"
                    className="max-w-[80%] rounded-md shadow-md object-contain"
                  />
                </div>
              </AccordionSection>

              {/* ----------------------------- 6. 주의사항 ----------------------------- */}
              <AccordionSection
                id={99}
                openSection={openSection}
                toggleSection={toggleSection}
                title="주의사항"
              >
                <ul className="list-disc pl-5 space-y-1 text-gray-700">
                  <li>시크릿 코드를 타인과 공유하지 마세요.</li>
                  <li>개인적인 화면 녹화는 금지됩니다.</li>
                  <li>테스트 중 다른 사이트 이동은 피해주세요.</li>
                  <li>
                    페이지 새로고침 또는 뒤로가기를 하면 모든 기록이
                    초기화됩니다.
                  </li>
                  <li>성실한 테스트 참여 부탁드립니다</li>
                </ul>
              </AccordionSection>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

/* ----------------------------- 아코디언 공통 컴포넌트 ----------------------------- */
function AccordionSection({
  id,
  title,
  openSection,
  toggleSection,
  children,
}: {
  id: number;
  title: string;
  openSection: number | null;
  toggleSection: (id: number) => void;
  children: ReactNode;
  icon?: ReactNode;
}) {
  const isOpen = openSection === id;
  return (
    <div
      className={`border border-gray-200 rounded-lg overflow-hidden bg-white ${
        isOpen ? 'shadow-md' : 'hover:shadow-md'
      } transition-shadow`}
    >
      <button
        onClick={() => toggleSection(id)}
        className={`w-full px-6 py-4 flex items-center justify-between transition-colors
          ${isOpen ? 'bg-orange-50' : 'hover:bg-orange-50'}
        `}
      >
        <div className="flex items-center gap-4 text-left flex-1">
          <div className="flex-shrink-0">
            <div className="bg-orange-500 text-white rounded-lg w-10 h-10 flex items-center justify-center font-bold text-lg">
              {id === 99 ? <AlertTriangle className="w-5 h-5" /> : String(id)}
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900">{title}</h3>
          </div>
        </div>

        <ChevronDown
          className={`w-5 h-5 text-gray-600 transition-transform duration-300 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
          {children}
        </div>
      )}
    </div>
  );
}
