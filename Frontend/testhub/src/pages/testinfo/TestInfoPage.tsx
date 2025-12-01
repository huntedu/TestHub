// src/pages/testinfo/TestInfoPage.tsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import TextButton from '@/components/common/TextButton';
import { PATH } from '@/app/path';
import { toast } from 'sonner';
import { getAnnouncements } from '@/api/announcement';
import TestInfoNavbar from '@/components/testinfo/TestInfoNavbar';
import { SearchBar } from '@/components/common/SearchBar';
import { FilterBar, type FilterConfig } from '@/components/common/FilterBar';

// Assets
const usersIcon = new URL('../../../assets/UsersIcon.png', import.meta.url).href;
const funnelIcon = new URL('../../../assets/FunnelIcon.png', import.meta.url).href;
const nullPhoto = new URL('../../../assets/nullPhoto.png', import.meta.url).href;
const noFileIcon = new URL('../../../assets/no_file.png', import.meta.url).href;

// Base URL for images (정적 리소스는 /api 없이 접근)
const IMAGE_BASE_URL = import.meta.env.VITE_WAS_URL ?? '';

// Types
type TestItem = {
	id: number;
	title: string;
	desc: string;
	thumbnailUrl: string;
	reward: number;
	currentParticipants: number;
	maxParticipants: number;
	isRecruiting: boolean;
};

// Constants
const SORT_FILTERS: FilterConfig[] = [
	{
		id: 'order',
		type: 'sort',
		items: [
			{ label: '최신순', value: 'latest' },
			{ label: '오래된순', value: 'oldest' },
		],
		defaultValue: 'latest',
		ariaLabel: '정렬 기준 선택',
	},
];

export default function TestInfoPage() {
	// State
	const [keyword, setKeyword] = useState('');
	const [rewardMin, setRewardMin] = useState<string>('');
	const [rewardMax, setRewardMax] = useState<string>('');
	const [appliedRewardMin, setAppliedRewardMin] = useState<number>(0);
	const [appliedRewardMax, setAppliedRewardMax] = useState<number>(Infinity);
	const [currentPage, setCurrentPage] = useState<number>(1);
	const [totalPages, setTotalPages] = useState<number>(1);
	const [allItems, setAllItems] = useState<TestItem[]>([]); // 전체 데이터
	const [items, setItems] = useState<TestItem[]>([]); // 현재 페이지 데이터
	const [loading, setLoading] = useState(false);
	const [sortBy, setSortBy] = useState<'LATEST' | 'OLDEST'>('LATEST');
	const [inProgress, setInProgress] = useState(true);
	const [closed, setClosed] = useState(true);
	const [appliedInProgress, setAppliedInProgress] = useState(true);
	const [appliedClosed, setAppliedClosed] = useState(true);
	const [isFilterOpen, setIsFilterOpen] = useState(false);
	const [isLargeScreen, setIsLargeScreen] = useState(window.innerWidth >= 1200);

	// 화면 크기 감지
	useEffect(() => {
		const handleResize = () => {
			setIsLargeScreen(window.innerWidth >= 1200);
		};

		window.addEventListener('resize', handleResize);
		return () => window.removeEventListener('resize', handleResize);
	}, []);

	// 화면 크기에 따른 페이지당 아이템 수
	const pageSize = isLargeScreen ? 6 : 3;

	// API 호출 - 전체 데이터 가져오기
	useEffect(() => {
		setLoading(true);
		setCurrentPage(1);

		// 항상 ALL로 전체 데이터 가져오기
		getAnnouncements({ sortBy, filter: 'ALL', page: 0, size: 9999 })
			.then((res) => {
				const content = Array.isArray(res) ? res : (res?.content ?? []);

				const mapped: TestItem[] = content.map((v: Record<string, unknown>, idx: number) => {
					// 이미지 URL 처리 (상대 경로 → 절대 URL)
					const rawImageUrl = (v.representativeImageUrl as string) ?? (v.thumbnailUrl as string) ?? (v.testLink as string) ?? '';
					let imageUrl = nullPhoto;
					if (rawImageUrl) {
						// 상대 경로면 IMAGE_BASE_URL을 앞에 붙임
						imageUrl = rawImageUrl.startsWith('http') ? rawImageUrl : `${IMAGE_BASE_URL}${rawImageUrl}`;
					}

					const status = (v.announcementStatus as string) ?? (v.status as string) ?? '';
					const isRecruiting = status === 'IN_PROGRESS';

					return {
						id: (v.announcement_id as number) ?? (v.id as number) ?? (v.announcementId as number) ?? idx,
						title: (v.title as string) ?? '',
						desc: (v.description as string) ?? '',
						thumbnailUrl: imageUrl,
						reward: Number((v.testPayment as number) ?? (v.reward as number) ?? 0),
						currentParticipants: Number((v.testParticipants as number) ?? (v.currentParticipants as number) ?? 0),
						maxParticipants: Number((v.testMaxApplicant as number) ?? (v.maxParticipants as number) ?? 0),
						isRecruiting, // IN_PROGRESS일 때만 true, COMPLETED이면 false (모집완료)
					};
				});

				// 전체 데이터 저장 (필터링 없이)
				setAllItems(mapped);
			})
			.catch((e: any) => {
				toast.error(e?.message ?? '공고 조회 실패');
			})
			.finally(() => setLoading(false));
	}, [sortBy]);

	// 검색어 trim
	const trimmedKeyword = keyword.trim().toLowerCase();

	// 현재 페이지 데이터 계산 (모든 필터링 포함)
	useEffect(() => {
		// 1. 모집상태 필터링
		let filtered = allItems;
		if (appliedInProgress && !appliedClosed) {
			// 모집중만
			filtered = allItems.filter(item => item.isRecruiting);
		} else if (!appliedInProgress && appliedClosed) {
			// 모집완료만
			filtered = allItems.filter(item => !item.isRecruiting);
		} else if (!appliedInProgress && !appliedClosed) {
			// 둘 다 체크 해제 - 아무것도 표시하지 않음
			filtered = [];
		}
		// 둘 다 체크 - 전체 표시 (filtered = allItems 유지)

		// 2. 리워드 필터링
		filtered = filtered.filter(item => {
			return item.reward >= appliedRewardMin && item.reward <= appliedRewardMax;
		});

		// 3. 검색 필터링
		if (trimmedKeyword) {
			filtered = filtered.filter(item => item.title.toLowerCase().includes(trimmedKeyword));
		}

		const start = (currentPage - 1) * pageSize;
		const end = start + pageSize;
		setItems(filtered.slice(start, end));
		
		// 필터링 후 페이지 수 재계산
		const newTotalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
		setTotalPages(newTotalPages);
		
		// 현재 페이지가 범위를 벗어나면 1페이지로
		if (currentPage > newTotalPages) {
			setCurrentPage(1);
		}
	}, [currentPage, allItems, appliedRewardMin, appliedRewardMax, appliedInProgress, appliedClosed, trimmedKeyword, pageSize]);

	// 필터 적용 핸들러
	const handleApplyFilter = () => {
		const minValue = rewardMin === '' ? 0 : Number(rewardMin);
		const maxValue = rewardMax === '' ? Infinity : Number(rewardMax);
		setAppliedRewardMin(minValue);
		setAppliedRewardMax(maxValue);
		setAppliedInProgress(inProgress);
		setAppliedClosed(closed);
		setCurrentPage(1);
		setIsFilterOpen(false);
	};

	// 검색 결과 개수 계산 (필터링된 데이터 개수와 동일)
	const filteredCount = allItems.filter(item => {
		// 모집상태 필터링
		if (!appliedInProgress && !appliedClosed) return true; // 둘 다 체크 해제 시 전체 표시
		if (appliedInProgress && !appliedClosed && !item.isRecruiting) return false;
		if (!appliedInProgress && appliedClosed && item.isRecruiting) return false;
		// 리워드 필터링
		if (item.reward < appliedRewardMin || item.reward > appliedRewardMax) return false;
		// 검색 필터링
		if (trimmedKeyword && !item.title.toLowerCase().includes(trimmedKeyword)) return false;
		return true;
	}).length;


	return (
		<div className='h-screen bg-[#F8F6F5] overflow-y-hidden'>
			{/* 네브바 */}
			<TestInfoNavbar />

			{/* 메인 콘텐츠 */}
			<div className='max-w-7xl mx-auto px-[26px] md:px-6 pt-[25px] pb-[100px] h-full overflow-y-auto overflow-x-hidden' style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
				<style>{`
					div::-webkit-scrollbar {
						display: none;
					}
					@media (max-width: 1199px) {
						.test-card-grid {
							grid-template-columns: 1fr !important;
						}
					}
					@media (min-width: 1200px) {
						.test-card-grid {
							grid-template-columns: repeat(2, 1fr) !important;
						}
					}
				`}</style>
				{/* 검색 및 필터 영역 */}
				<div className='mb-4'>
					<div className='flex items-center justify-between gap-4'>
						{/* 검색바 */}
						<div className='flex items-center gap-2 flex-1 min-w-0'>
							<SearchBar
								value={keyword}
								onChange={(value) => {
									setKeyword(value);
									setCurrentPage(1);
								}}
								placeholder='프로젝트 명을 검색...'
								className='w-[280px] md:w-[400px]'
							/>
							{/* 필터 아이콘 버튼 */}
							<button
								type='button'
								onClick={() => setIsFilterOpen(true)}
								className='p-2 border border-gray-300 rounded-md bg-white hover:bg-gray-50 transition-colors flex items-center justify-center flex-shrink-0'
								aria-label='필터'
							>
								<svg
									width='16'
									height='16'
									viewBox='0 0 24 24'
									fill='none'
									stroke='currentColor'
									strokeWidth='2'
									strokeLinecap='round'
									strokeLinejoin='round'
								>
									<path d='M22 3H2l8 9.46V19l4 2v-8.54L22 3z' />
								</svg>
							</button>
							{trimmedKeyword && (
								<span className='text-caption text-gray-600 whitespace-nowrap ml-2 hidden md:block'>
									{filteredCount}개의 검색 결과
								</span>
							)}
						</div>

						{/* 우측: 정렬 기준 */}
						<div className='flex items-center gap-4'>
							<FilterBar configs={SORT_FILTERS} onChange={(s) => {
								setSortBy(s.order === 'oldest' ? 'OLDEST' : 'LATEST');
							}} />
						</div>
					</div>
				</div>
				{/* 프로젝트 카드 그리드 (반응형: 작은 화면 1열, 큰 화면 2열) */}
				<div className='pt-[10px] pb-[10px] overflow-x-hidden w-full'>
					<div className='grid gap-4 test-card-grid w-full' style={{ gridTemplateColumns: 'repeat(2, 1fr)', maxWidth: '100%' }}>
						{loading && (
							<div className='text-caption text-gray-600 px-2 py-2 text-center' style={{ gridColumn: '1 / -1' }}>불러오는 중...</div>
						)}
						{!loading && items.length === 0 && (
							<div className='flex flex-col items-center justify-center px-2 py-6 min-h-[400px]' style={{ gridColumn: '1 / -1' }}>
								<img src={noFileIcon} alt='공고 없음' className='mb-4 w-[120px] h-auto' />
								<p className='text-caption text-center' style={{ color: 'var(--color-primary)' }}>
									표시할 공고가 없습니다
								</p>
							</div>
						)}
						{items.map((item) => (
							<TestItemCard key={item.id} item={item} />
						))}
					</div>
				</div>

				{/* 페이지네이션 (고정 위치) */}
				<div className='h-[80px] flex items-center justify-center fixed bottom-[15px] left-0 right-0 bg-[#F8F6F5]/0 z-30'>
					{!loading && items.length > 0 && (
						<Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
					)}
				</div>
			</div>

			{/* 필터 (인라인) */}
			{isFilterOpen && (
				<div className='fixed inset-0 z-50 flex items-center justify-center bg-black/50' onClick={() => setIsFilterOpen(false)}>
					<div 
						className='bg-white rounded-[10px] p-[24px]'
						style={{ width: '300px', maxWidth: '90vw' }}
						onClick={(e) => e.stopPropagation()}
					>
						<div className='flex items-center gap-2 text-body font-bold text-gray-900 mb-6'>
							<img src={funnelIcon} alt='filter' className='w-[16px] h-[16px]' />
							<span>필터</span>
						</div>

						<div className='space-y-6 px-2'>
							{/* 모집상태 */}
							<div>
								<p className='text-body font-semibold mb-3'>모집상태</p>
								<div className='flex items-center gap-4'>
									<label className='text-caption flex items-center gap-2 cursor-pointer'>
										<input
											type='checkbox'
											className='w-4 h-4 cursor-pointer'
											style={{ accentColor: 'var(--color-primary)' }}
											checked={inProgress}
											onChange={(e) => setInProgress(e.target.checked)}
										/>
										<span>모집중</span>
									</label>
									<label className='text-caption flex items-center gap-2 cursor-pointer'>
										<input
											type='checkbox'
											className='w-4 h-4 cursor-pointer'
											style={{ accentColor: 'var(--color-primary)' }}
											checked={closed}
											onChange={(e) => setClosed(e.target.checked)}
										/>
										<span>모집완료</span>
									</label>
								</div>
							</div>

							<div className='h-px bg-gray-300' />

							{/* 리워드 */}
							<div>
								<p className='text-body font-semibold mb-3'>리워드</p>
								<div className='flex flex-col gap-[10px]'>
									<div className='flex items-center gap-1'>
										<label className='text-caption text-gray-600 block min-w-[54px]'>최소가격</label>
										<span className='text-caption'>₩</span>
										<input
											type='text'
											value={rewardMin ? Number(rewardMin).toLocaleString() : ''}
											onChange={(e) => {
												const value = e.target.value.replace(/[^0-9]/g, '');
												if (value === '' || Number(value) >= 0) {
													setRewardMin(value);
												}
											}}
											className='flex-1 max-w-[100px] px-2 py-[6px] text-caption border border-gray-300 rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary'
										/>
									</div>
									<div className='flex items-center gap-1'>
										<label className='text-caption text-gray-600 block min-w-[54px]'>최대가격</label>
										<span className='text-caption'>₩</span>
										<input
											type='text'
											value={rewardMax ? Number(rewardMax).toLocaleString() : ''}
											onChange={(e) => {
												const value = e.target.value.replace(/[^0-9]/g, '');
												if (value === '' || Number(value) >= 0) {
													setRewardMax(value);
												}
											}}
											className='flex-1 max-w-[100px] px-2 py-[6px] text-caption border border-gray-300 rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary'
										/>
									</div>
								</div>
							</div>

							{/* 적용 버튼 */}
							<div className='pt-4'>
								<button
									type='button'
									onClick={handleApplyFilter}
									className='w-full py-[8px] bg-[var(--color-primary)] text-white text-caption font-semibold rounded-lg hover:opacity-90 transition-opacity'
								>
									필터 적용
								</button>
							</div>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}

// 테스트 아이템 카드
function TestItemCard({ item }: { item: TestItem }) {
	const { id, title, desc = '', thumbnailUrl, reward, currentParticipants, maxParticipants, isRecruiting } = item;

	return (
		<article 
			className='rounded-[12px] px-[5px] py-[10px] md:py-[12px] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.06)] flex items-center gap-[12px] md:gap-[16px] w-full box-border min-w-0 overflow-hidden'
			style={{ maxWidth: '100%', boxSizing: 'border-box' }}
		>
			{/* 이미지 (좌측) */}
			<div className='w-[140px] md:w-[200px] aspect-[16/9] mx-[8px] md:mx-[10px] rounded-[10px] overflow-hidden bg-gray-200 flex-shrink-0'>
				{thumbnailUrl && thumbnailUrl !== nullPhoto ? (
					<img
						src={thumbnailUrl}
						alt={title}
						className='w-full h-full object-cover'
					/>
				) : (
					<div className='w-full h-full flex items-center justify-center text-gray-400 border-2 border-dashed border-gray-300'>
						<span className='text-[20px] text-gray-300'>✕</span>
					</div>
				)}
			</div>

			{/* 내용 (우측) */}
			<div className='flex-1 min-w-0 flex flex-col justify-between h-auto min-h-[96px] md:h-[108px] pr-[4px] md:pr-[8px] overflow-hidden'>
				<div className='flex items-center gap-[8px] md:gap-[12px] min-w-0'>
					{/* 모집중/모집완료 */}
					<span 
						className='px-[8px] md:px-[10px] py-[3px] md:py-[4px] rounded-[6px] text-[11px] md:text-[12px] font-medium flex-shrink-0'
						style={
							isRecruiting
								? { backgroundColor: 'var(--color-primary)', color: '#FFFFFF' }
								: { backgroundColor: '#E0E0E0', color: '#FFFFFF' }
						}
					>
						{isRecruiting ? '모집중' : '모집완료'}
					</span>
					<h3
						className='text-body flex-1 text-ellipsis whitespace-nowrap overflow-hidden'
						style={{ fontWeight: 700, lineHeight: '1.2' }}
						title={title}
					>
						{title}
					</h3>
				</div>

				{/* 설명글: 자동 두 줄 표시 */}
				<div 
					className='text-caption text-gray-700 leading-snug line-clamp-2'
					style={{ 
						wordBreak: 'keep-all', 
						overflowWrap: 'break-word',
						display: '-webkit-box',
						WebkitLineClamp: 2,
						WebkitBoxOrient: 'vertical',
						overflow: 'hidden',
						maxHeight: '2.8em'
					}}
				>
					{desc}
				</div>

				<div className='flex items-center gap-[12px] md:gap-[20px] flex-wrap'>
					{/* 리워드 */}
					<div className='flex items-center gap-[4px] md:gap-[6px]'>
						<div 
							className='w-[18px] md:w-[22px] h-[18px] md:h-[22px] rounded-full flex items-center justify-center'
							style={{ backgroundColor: '#E8F5E9' }}
						>
							<span className='text-[10px] md:text-[11px] font-bold' style={{ color: '#6EC26B' }}>₩</span>
						</div>
						<span className='text-[12px] md:text-[13px] font-semibold' style={{ color: '#6EC26B' }}>
							{reward.toLocaleString()}
						</span>
					</div>

					{/* 인원수 */}
					<div className='flex items-center gap-[4px] md:gap-[6px]'>
						<div 
							className='w-[18px] md:w-[22px] h-[18px] md:h-[22px] rounded-full flex items-center justify-center'
							style={{ backgroundColor: '#FFF4E6' }}
						>
							<img src={usersIcon} alt='user' className='w-[10px] md:w-[12px] h-[10px] md:h-[12px]' />
						</div>
						<span className='text-[12px] md:text-[13px] font-medium' style={{ color: '#FF8A00' }}>
							{currentParticipants} / {maxParticipants}
						</span>
					</div>
					<div className='flex-1' />
					<Link to={PATH.testinfo.detail(id)} className='hidden md:block'>
						<TextButton label='자세히 보기' variant='primary' />
					</Link>
					<Link to={PATH.testinfo.detail(id)} className='block md:hidden'>
						<TextButton label='자세히' variant='primary' />
					</Link>
				</div>
			</div>
		</article>
	);
}

// 페이지네이션
function Pagination({
	currentPage,
	totalPages,
	onPageChange,
}: {
	currentPage: number;
	totalPages: number;
	onPageChange: (page: number) => void;
}) {
	const [isLargeScreen, setIsLargeScreen] = useState(window.innerWidth >= 1200);

	useEffect(() => {
		const handleResize = () => {
			setIsLargeScreen(window.innerWidth >= 1200);
		};

		window.addEventListener('resize', handleResize);
		return () => window.removeEventListener('resize', handleResize);
	}, []);

	const buttonClass = 'w-[36px] h-[36px] rounded-[10px] flex items-center justify-center border-0 shadow-[0_2px_8px_rgba(0,0,0,0.08)]';

	// 작은/중간 화면: 현재 페이지 기준으로 앞뒤 1개씩 총 3개만 표시
	const getVisiblePages = () => {
		if (isLargeScreen) {
			// 큰 화면: 모든 페이지 표시
			return Array.from({ length: totalPages }, (_, i) => i + 1);
		} else {
			// 작은/중간 화면: 현재 페이지 기준으로 앞뒤 1개씩
			const pages: number[] = [];
			const start = Math.max(1, currentPage - 1);
			const end = Math.min(totalPages, currentPage + 1);
			
			for (let i = start; i <= end; i++) {
				pages.push(i);
			}
			return pages;
		}
	};

	const visiblePages = getVisiblePages();

	return (
		<div className='flex items-center justify-center gap-[3px]'>
			<button
				type='button'
				onClick={() => currentPage > 1 && onPageChange(currentPage - 1)}
				disabled={currentPage === 1}
				className={`${buttonClass} bg-white disabled:opacity-40`}
				style={{ fontSize: '12px' }}
				aria-label='이전 페이지'
			>
				&lt;
			</button>

			{visiblePages.map((page) => (
				<button
					key={page}
					type='button'
					onClick={() => onPageChange(page)}
					className={`${buttonClass} font-bold ${
						currentPage === page ? 'bg-[var(--color-primary)] text-white' : 'bg-white text-black'
					}`}
					style={{ fontSize: '12px' }}
					aria-label={`페이지 ${page}`}
				>
					{page}
				</button>
			))}

			<button
				type='button'
				onClick={() => currentPage < totalPages && onPageChange(currentPage + 1)}
				disabled={currentPage === totalPages}
				className={`${buttonClass} bg-white disabled:opacity-40`}
				style={{ fontSize: '12px' }}
				aria-label='다음 페이지'
			>
				&gt;
			</button>
		</div>
	);
}
