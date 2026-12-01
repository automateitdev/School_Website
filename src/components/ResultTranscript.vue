<template>
	<div class="transcript">
		<header class="transcript-header">
			<img v-if="student.photo" :src="student.photo" alt="Student Photo" class="student-photo" />
			<div class="institute">
				<h4 class="institute-name">{{ t.institute.name }}</h4>
				<div v-if="t.institute.address">{{ t.institute.address }}</div>
				<div v-if="t.institute.contact || t.institute.email">Contact: {{ t.institute.contact }} | Email: {{ t.institute.email }}</div>
				<img v-if="t.institute.logo" :src="t.institute.logo" alt="Logo" class="institute-logo" />
				<div class="title-bar">ACADEMIC TRANSCRIPT</div>
			</div>
			<table class="grading">
				<thead><tr><th>Range(%)</th><th>Grade</th><th>GP</th></tr></thead>
				<tbody>
					<tr v-for="(g, i) in gradingRows" :key="i"><td>{{ g.range }}</td><td>{{ g.grade }}</td><td>{{ g.grade_point }}</td></tr>
				</tbody>
			</table>
		</header>

		<div class="info">
			<div>
				<div><span>Name</span>: <b>{{ student.name }}</b></div>
				<div><span>Father</span>: {{ t.student.father || 'N/A' }}</div>
				<div><span>Mother</span>: {{ t.student.mother || 'N/A' }}</div>
				<div><span>Student ID</span>: {{ student.student_id || 'N/A' }}</div>
				<div><span>Roll</span>: {{ student.roll || 'N/A' }}</div>
			</div>
			<div>
				<div><span>Exam</span>: <b>{{ examName }}</b></div>
				<div><span>Year</span>: {{ t.student.year || 'N/A' }}</div>
				<div><span>Department</span>: {{ t.student.department || 'N/A' }}</div>
				<div><span>Group</span>: {{ student.group || 'N/A' }}</div>
				<div><span>Class–Shift–Section</span>: {{ t.student.class_shift_section }}</div>
			</div>
		</div>

		<div class="table-scroll">
			<table class="marks">
				<thead>
					<tr>
						<th rowspan="2">Name of Subject</th>
						<th rowspan="2">Full Marks</th>
						<th rowspan="2">Highest Marks</th>
						<th :colspan="partCols" class="obtained">Obtained Marks</th>
						<th rowspan="2">Total Marks</th>
						<th v-if="t.is_conversion" rowspan="2">Converted Marks</th>
						<template v-if="t.is_grace_configured">
							<th rowspan="2">Grace Marks</th>
							<th rowspan="2">Final Marks</th>
						</template>
						<th v-if="showGradePoint" rowspan="2">Grade Point</th>
						<th rowspan="2">Letter Grade</th>
					</tr>
					<tr>
						<th v-for="key in partKeys" :key="key">{{ key }}</th>
						<th v-if="!partKeys.length"></th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="(r, i) in mainRows" :key="i">
						<td class="subject">{{ r.name }}</td>
						<td>{{ r.full }}</td>
						<td>{{ r.highest }}</td>
						<td v-for="key in partKeys" :key="key">{{ r.parts?.[key] ?? '' }}</td>
						<td v-if="!partKeys.length"></td>
						<td>{{ formatMarks(r.total) }}</td>
						<td v-if="t.is_conversion">{{ r.converted ?? '' }}</td>
						<template v-if="t.is_grace_configured">
							<td>{{ r.grace ?? '' }}</td>
							<td>{{ r.final ?? '' }}</td>
						</template>
						<template v-if="r.gradeRows">
							<td v-if="showGradePoint" :rowspan="r.gradeRows">{{ r.gradePoint }}</td>
							<td :rowspan="r.gradeRows">{{ r.grade }}</td>
						</template>
					</tr>
					<tr class="total">
						<td class="label">Total Marks</td>
						<td>{{ totals.fullWithoutOptional }}</td>
						<td :colspan="1 + partCols + extraCols"></td>
						<td>{{ formatMarks(row.total_mark_without_optional) }}</td>
						<td v-if="showGradePoint">{{ row.gpa_without_optional }}</td>
						<td>{{ row.letter_grade_without_optional }}</td>
					</tr>
				</tbody>
				<tbody v-if="optionalRows.length" class="small-table">
					<tr class="section-row"><td :colspan="columnCount">4th Subjects</td></tr>
					<tr v-for="(r, i) in optionalRows" :key="i">
						<td class="subject">{{ r.name }}</td>
						<td>{{ r.full }}</td>
						<td>{{ r.highest }}</td>
						<td v-for="key in partKeys" :key="key">{{ r.parts?.[key] ?? '' }}</td>
						<td v-if="!partKeys.length"></td>
						<td>{{ formatMarks(r.total) }}</td>
						<td v-if="t.is_conversion">{{ r.converted ?? '' }}</td>
						<template v-if="t.is_grace_configured">
							<td>{{ r.grace ?? '' }}</td>
							<td>{{ r.final ?? '' }}</td>
						</template>
						<td v-if="showGradePoint">{{ r.gradePoint }}</td>
						<td>{{ r.grade }}</td>
					</tr>
					<tr class="total">
						<td class="label">Total Marks(with 4th Subject)</td>
						<td>{{ totals.fullAll }}</td>
						<td :colspan="1 + partCols + extraCols"></td>
						<td>{{ formatMarks(row.total_mark_with_optional) }}</td>
						<td v-if="showGradePoint">{{ row.gpa_with_optional }}</td>
						<td>{{ row.letter_grade_with_optional }}</td>
					</tr>
				</tbody>
				<tbody v-if="assessmentRows.length" class="small-table">
					<tr class="section-row"><td :colspan="columnCount">Additional Assessment</td></tr>
					<tr v-for="(r, i) in assessmentRows" :key="i">
						<td class="subject">{{ r.name }}</td>
						<td>{{ r.full ?? '' }}</td>
						<td></td>
						<td :colspan="partCols"></td>
						<td>{{ formatMarks(r.obtained) }}</td>
						<td v-if="extraCols" :colspan="extraCols"></td>
						<td v-if="showGradePoint">-</td>
						<td>-</td>
					</tr>
					<tr class="total">
						<td class="label-left" :colspan="3 + partCols + extraCols">Total Marks with Additional Assessment</td>
						<td>{{ formatMarks(assessmentGrandTotal) }}</td>
						<td v-if="showGradePoint"></td>
						<td></td>
					</tr>
				</tbody>
				<tbody v-if="uncountableRows.length" class="small-table">
					<tr class="section-row"><td :colspan="columnCount">Uncountable Subjects</td></tr>
					<tr v-for="(r, i) in uncountableRows" :key="i">
						<td class="subject">{{ r.name }}</td>
						<td>{{ r.full }}</td>
						<td>{{ r.highest }}</td>
						<td v-for="key in partKeys" :key="key">{{ r.parts?.[key] ?? '' }}</td>
						<td v-if="!partKeys.length"></td>
						<td>{{ formatMarks(r.total) }}</td>
						<td v-if="t.is_conversion">{{ r.converted ?? '' }}</td>
						<template v-if="t.is_grace_configured">
							<td>{{ r.grace ?? '' }}</td>
							<td>{{ r.final ?? '' }}</td>
						</template>
						<td v-if="showGradePoint">{{ r.gradePoint }}</td>
						<td>{{ r.grade }}</td>
					</tr>
				</tbody>
			</table>
		</div>

		<div class="bottom">
			<div>
				<table class="box">
					<thead><tr><th colspan="2">Summary</th></tr></thead>
					<tbody>
						<tr><td>Result Status</td><td>{{ row.result_status }}</td></tr>
						<tr v-for="pos in meritPositions" :key="pos.name"><td>{{ pos.name }}</td><td>{{ pos.value }}</td></tr>
						<tr><td>Failed Subject(s)</td><td>{{ failedSubjectCount }}</td></tr>
						<tr><td>Total Working Days</td><td>{{ t.attendance_count?.total_working_days ?? '' }}</td></tr>
						<tr><td>Total Present</td><td>{{ t.attendance_count?.total_present_days ?? '' }}</td></tr>
						<tr><td>Total Absent</td><td>{{ t.attendance_count?.total_absent_days ?? '' }}</td></tr>
					</tbody>
				</table>
			</div>
			<div>
				<table class="box grid">
					<thead><tr><th colspan="4">Remarks</th></tr></thead>
					<tbody>
						<tr v-for="(r, i) in remarkRows" :key="i"><td>{{ r[0] }}</td><td></td><td>{{ r[1] }}</td><td></td></tr>
					</tbody>
				</table>
				<div class="comments"><b>Comments:</b> <span>{{ comment }}</span></div>
			</div>
			<div>
				<table class="box">
					<thead><tr><th colspan="2">Co-Curricular Activities</th></tr></thead>
					<tbody>
						<tr v-for="name in ['Sports', 'Cultural Function', 'Scout/BNCC', 'Math Olympiad']" :key="name"><td>{{ name }}</td><td></td></tr>
					</tbody>
				</table>
			</div>
		</div>
	</div>
</template>

<script setup>
	import { computed } from "vue";

	// Same layout and numbers as the institute portal's ACADEMIC TRANSCRIPT PDF
	// (edumate-institute-frontend composables/useStaticMarksheetPdf.js).
	const props = defineProps({
		transcript: { type: Object, required: true },
		student: { type: Object, required: true },
		examName: { type: String, default: "" },
	});

	const t = computed(() => props.transcript);
	const row = computed(() => t.value.row ?? {});

	const MERIT_FIELDS = {
		"Class Wise": "class_position",
		"Section Wise": "section_position",
		"Group Wise": "group_position",
		"Shift Wise": "shift_position",
		"Gender Wise": "gender_position",
		"Religion Wise": "religion_position",
		"Shift & Group Wise": "shift_group_merit_position",
	};

	const fullMarksMap = computed(() => Object.fromEntries((t.value.full_marks ?? []).map((item) => [item.subject_id, item.full_mark])));
	const highestMarksMap = computed(() => Object.fromEntries((t.value.highest_marks ?? []).map((item) => [item.subject_id, item.highest_mark || 0])));

	// exam_config.result_view 'Result Status' drops the Grade Point column.
	const showGradePoint = computed(() => t.value.exam_config?.result_view !== "Result Status");

	function formatMarks(value) {
		if (value === null || value === undefined || value === "") return "";
		const num = Number(value);
		if (Number.isNaN(num)) return value;
		return Number.isInteger(num) ? num : num.toFixed(2);
	}

	// Only-add-to-total subjects (e.g. attendance marks) have no real grade.
	const gradeCell = (sub, value) => (sub?.only_add_to_total ? "-" : value ?? "");

	// Subjects (and a combined subject's papers) in subject config serial order.
	const sortedSubjects = computed(() => {
		const subjects = row.value.subjects ?? [];
		const config = t.value.subject_config ?? [];
		if (!config.length) return subjects;

		const serialMap = {};
		const combinedSerialMap = {};
		config.forEach((c) => {
			serialMap[c.institute_subject_id] = c.serial_no;
			if (c.combined_subject_id !== null) combinedSerialMap[c.combined_subject_id] = c.serial_no;
		});
		const serialOf = (s) => (s.is_combined && s.combined_id ? combinedSerialMap[s.combined_id] || 999 : (s.subject_id && serialMap[s.subject_id]) || 999);

		return subjects
			.map((s) => (s.is_combined && s.parts?.length > 1 ? { ...s, parts: [...s.parts].sort((a, b) => (serialMap[a.subject_id] || 999) - (serialMap[b.subject_id] || 999)) } : s))
			.sort((a, b) => {
				const diff = serialOf(a) - serialOf(b);
				if (diff) return diff;
				return (a.is_combined ? a.combined_name : a.subject_name).localeCompare(b.is_combined ? b.combined_name : b.subject_name);
			});
	});

	// Mark part columns (SBA, CQ, MCQ, PR ...) in exam code slot order.
	const partKeys = computed(() => {
		const keys = new Set();
		sortedSubjects.value.forEach((s) => {
			(s.is_combined && s.parts ? s.parts : [s]).forEach((p) => Object.keys(p.part_marks ?? {}).forEach((k) => keys.add(k)));
		});

		const raw = t.value.exam_codes;
		const codes = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? Object.values(raw) : [];
		const slot = {};
		codes.forEach((c) => {
			const match = /(\d+)/.exec(c?.code_title || "");
			if (c?.exam_code && match) slot[c.exam_code] = parseInt(match[1], 10);
		});

		return [...keys].sort((a, b) => {
			if (slot[a] === undefined && slot[b] === undefined) return 0;
			if (slot[a] === undefined) return 1;
			if (slot[b] === undefined) return -1;
			return slot[a] - slot[b];
		});
	});
	const partCols = computed(() => Math.max(partKeys.value.length, 1));
	const extraCols = computed(() => (t.value.is_conversion ? 1 : 0) + (t.value.is_grace_configured ? 2 : 0));
	const columnCount = computed(() => 4 + partCols.value + extraCols.value + (showGradePoint.value ? 2 : 1));

	const singleRow = (sub) => ({
		name: sub.subject_name,
		full: fullMarksMap.value[sub.subject_id] ?? sub.total_max_mark ?? 0,
		highest: highestMarksMap.value[sub.subject_id] ?? 0,
		parts: sub.part_marks,
		total: sub.total_marks,
		converted: sub.converted_mark,
		grace: sub.grace_mark,
		final: sub.final_mark,
		gradeRows: 1,
		gradePoint: gradeCell(sub, sub.grade_point),
		grade: gradeCell(sub, sub.grade),
	});

	const mainRows = computed(() =>
		sortedSubjects.value.flatMap((sub) => {
			if (sub.is_combined && sub.parts?.length) {
				return sub.parts.map((p, i) => ({
					name: `${p.subject_name} (${sub.combined_name})`,
					full: fullMarksMap.value[p.subject_id] ?? p.max_mark ?? "",
					highest: highestMarksMap.value[p.subject_id] ?? "",
					parts: p.part_marks,
					total: p.total_marks,
					converted: p.converted_mark,
					grace: p.grace_mark,
					final: p.final_mark,
					gradeRows: i === 0 ? sub.parts.length : 0,
					gradePoint: gradeCell(sub, sub.combined_grade_point),
					grade: gradeCell(sub, sub.combined_grade),
				}));
			}
			return !sub.is_optional && !sub.is_uncountable ? [singleRow(sub)] : [];
		})
	);
	const optionalRows = computed(() => sortedSubjects.value.filter((s) => s.is_optional).map(singleRow));
	const uncountableRows = computed(() => sortedSubjects.value.filter((s) => s.is_uncountable).map(singleRow));

	const totals = computed(() => {
		let fullWithoutOptional = 0;
		let fullAll = 0;
		sortedSubjects.value.forEach((sub) => {
			if (sub.is_uncountable) return;
			const fulls = sub.is_combined && sub.parts ? sub.parts.map((p) => fullMarksMap.value[p.subject_id] ?? p.max_mark ?? 0) : [fullMarksMap.value[sub.subject_id] ?? sub.total_max_mark ?? 0];
			fulls.forEach((f) => {
				fullAll += f;
				if (!sub.is_optional) fullWithoutOptional += f;
			});
		});
		return { fullWithoutOptional: formatMarks(fullWithoutOptional), fullAll: formatMarks(fullAll) };
	});

	const failedSubjectCount = computed(
		() =>
			sortedSubjects.value.filter((sub) => {
				if (sub.is_combined && sub.parts) return sub.combined_grade === "F" || sub.combined_grade_point === 0;
				return !sub.is_uncountable && !sub.is_optional && !sub.only_add_to_total && (sub.grade === "F" || sub.grade_point === 0);
			}).length
	);

	const assessmentRows = computed(() => {
		const attendance = row.value.assessment_attendance;
		const cocurricular = Array.isArray(row.value.cocurricular) ? row.value.cocurricular : [];
		const rows = [];
		if (attendance) rows.push({ name: "Attendance", full: attendance.full_mark, obtained: attendance.obtained_mark ?? row.value.assessment_attendance_mark });
		cocurricular.forEach((c) => rows.push({ name: c.assessment_name || "Co-curricular", full: c.assessment_mark, obtained: c.obtained_mark }));
		return rows;
	});
	// Added onto the with-4th-subject total when there is a 4th subject.
	const assessmentGrandTotal = computed(() => {
		const additional = assessmentRows.value.reduce((sum, r) => sum + (Number(r.obtained) || 0), 0);
		const base = Number(optionalRows.value.length ? row.value.total_mark_with_optional : row.value.total_mark_without_optional) || 0;
		return base + additional;
	});

	const meritPositions = computed(() => {
		const config = t.value.exam_config;
		if (!config) return [];
		const types = [config.first_merit_position];
		if (config.second_merit_position && config.second_merit_position !== config.first_merit_position) types.push(config.second_merit_position);
		const failed = (row.value.failed_subject_count ?? 0) > 0 || String(row.value.result_status ?? "").toLowerCase().includes("fail");
		return types.filter(Boolean).map((name) => ({ name, value: failed ? "-" : t.value.merit_info?.[MERIT_FIELDS[name]] ?? "N/A" }));
	});

	const gradingRows = computed(() => {
		const floor = (v) => (v === null || v === undefined || v === "" || Number.isNaN(parseFloat(v)) ? v : Math.floor(parseFloat(v)));
		return [...(t.value.exam_grade ?? [])]
			.sort((a, b) => parseFloat(b.from_mark) - parseFloat(a.from_mark))
			.map((g) => ({ range: `${floor(g.from_mark)}–${floor(g.to_mark)}`, grade: g.grade, grade_point: g.grade_point }));
	});

	// The remark labels in two columns of four, as on the PDF.
	const remarkRows = computed(() => {
		const labels = (t.value.exam_grade ?? []).map((g) => g.result_status || "").filter(Boolean);
		return [0, 1, 2, 3].map((i) => [labels[i] ?? "", labels[i + 4] ?? ""]);
	});

	// The comment of the grade the student got (with 4th subject first).
	const comment = computed(() => {
		const grades = t.value.exam_grade ?? [];
		for (const letter of [row.value.letter_grade_with_optional, row.value.letter_grade_without_optional]) {
			const match = letter && grades.find((g) => g.grade === letter);
			if (match?.comment) return match.comment;
		}
		return "";
	});
</script>

<style scoped>
	.transcript {
		border: 4px double #780000;
		padding: 16px;
		background: #fff;
		color: #000;
		font-size: 14px;
	}
	.transcript b {
		font-weight: 700;
	}
	/* Equal side columns keep the institute block centred on the page,
	   with the photo (if any) on the left and the grading table on the right. */
	.transcript-header {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: start;
		gap: 12px;
		margin-bottom: 12px;
	}
	.transcript-header .student-photo {
		grid-column: 1;
		justify-self: start;
	}
	.transcript-header .institute {
		grid-column: 2;
	}
	.transcript-header .grading {
		grid-column: 3;
		justify-self: end;
	}
	.student-photo {
		width: 90px;
		height: 120px;
		object-fit: cover;
		border: 1px solid #ccc;
	}
	.institute {
		flex: 1;
		text-align: center;
		font-size: 12px;
	}
	.institute-name {
		margin: 0 0 4px;
		font-size: 20px;
		font-weight: 700;
	}
	.institute-logo {
		display: block;
		width: 56px;
		margin: 6px auto 0;
	}
	.title-bar {
		display: inline-block;
		margin-top: 8px;
		padding: 6px 48px;
		border-radius: 10px;
		background: #8b4513;
		color: #fff;
		font-size: 16px;
		-webkit-print-color-adjust: exact;
		print-color-adjust: exact;
	}
	.grading {
		font-size: 10px;
		border-collapse: collapse;
	}
	.grading th,
	.grading td {
		border: 1px solid #000;
		padding: 1px 6px;
		text-align: center;
	}
	.info {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0 16px;
		margin-bottom: 10px;
	}
	.table-scroll {
		overflow-x: auto;
	}
	.info span {
		display: inline-block;
		min-width: 150px;
	}
	.marks {
		width: 100%;
		border-collapse: collapse;
		margin-bottom: 4px;
	}
	.marks th,
	.marks td {
		border: 1px solid #000;
		padding: 4px 6px;
		text-align: center;
		vertical-align: middle;
	}
	.marks thead th {
		background: #e6e6e6;
	}
	.marks th.obtained {
		background: #c8c8c8;
	}
	.marks td.subject,
	.marks td.label-left {
		text-align: left;
	}
	.marks td.label {
		text-align: right;
	}
	.marks tr.total td {
		background: #ffffcc;
		font-weight: bold;
	}
	.marks thead th,
	.marks tr.total td {
		-webkit-print-color-adjust: exact;
		print-color-adjust: exact;
	}
	.small-table {
		font-size: 12px;
	}
	.marks tr.section-row td {
		border-left: none;
		border-right: none;
		padding: 6px 0 2px;
		text-align: left;
		font-weight: bold;
		font-size: 12px;
	}
	.bottom {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
		margin-top: 8px;
		font-size: 11px;
	}
	@media (max-width: 640px) {
		.transcript-header {
			grid-template-columns: 1fr;
			justify-items: center;
		}
		.transcript-header > * {
			grid-column: 1 !important;
			justify-self: center !important;
		}
		.info,
		.bottom {
			grid-template-columns: 1fr;
		}
	}
	.box {
		width: 100%;
		border-collapse: collapse;
		border: 1px solid #000;
	}
	.box th {
		background: #dcdcdc;
		text-align: left;
		padding: 2px 4px;
	}
	.box td {
		padding: 1px 4px;
	}
	.box td + td {
		text-align: center;
	}
	.box.grid td {
		border: 1px solid #000;
	}
	.comments {
		border: 1px solid #000;
		border-top: none;
		padding: 4px;
	}
	/* Keep the columns side by side on paper and tighten spacing so the
	   transcript fits on one A4 page. */
	@media print {
		.transcript {
			font-size: 11px;
			padding: 10px;
		}
		.transcript-header {
			margin-bottom: 6px;
		}
		.student-photo {
			width: 75px;
			height: 100px;
		}
		.info {
			margin-bottom: 6px;
		}
		.info {
			grid-template-columns: 1fr 1fr;
		}
		.table-scroll {
			overflow: visible;
		}
		.info span {
			min-width: 120px;
		}
		.marks th,
		.marks td {
			padding: 2px 4px;
		}
		.marks tr {
			break-inside: avoid;
		}
		.small-table {
			font-size: 10px;
		}
		.bottom {
			grid-template-columns: repeat(3, 1fr);
			font-size: 10px;
		}
	}
</style>
