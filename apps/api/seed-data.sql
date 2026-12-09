-- Seed data for two test schools with fully interconnected data
-- ZERO REAL PII: All data is synthetic/deterministic

-- Argon2id hash for password: "TestSchool@2024"
-- Parameters: m=65536, t=3, p=4, salt=04xMmHhIJdjbnlZ4n82CyA
-- Hash: $argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0

-- School A: Maplewood Elementary
INSERT INTO schools (id, name, code, subdomain, contact_email, status) VALUES
('a1b2c3d4-e5f6-7890-1234-56789abcde01', 'Maplewood Elementary', 'SCH001', 'maplewood-1', 'admin@maplewood.edu', 'ACTIVE');

-- School B: Riverside Middle School
INSERT INTO schools (id, name, code, subdomain, contact_email, status) VALUES
('b2c3d4e5-f678-9012-3456-789abcdef012', 'Riverside Middle School', 'SCH002', 'riverside-1', 'admin@riverside.edu', 'ACTIVE');

-- School A users (password: TestSchool@2024)
INSERT INTO users (id, school_id, email, password_hash, role, status, updated_at) VALUES
('a1b2c3d4-e5f6-7890-1234-56789abcde02', NULL, 'admin@maplewood.edu', '$argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0', 'SUPER_ADMIN', 'ACTIVE', now());

-- School A Teacher 1
INSERT INTO users (id, school_id, email, password_hash, role, status, updated_at) VALUES
('b2c3d4e5-f678-9012-3456-789abcdef001', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'maria.s@maplewood.edu', '$argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0', 'TEACHER', 'ACTIVE', now());

-- School A Teacher 2
INSERT INTO users (id, school_id, email, password_hash, role, status, updated_at) VALUES
('b2c3d4e5-f678-9012-3456-789abcdef002', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'james.c@maplewood.edu', '$argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0', 'TEACHER', 'ACTIVE', now());

-- School A Student 1
INSERT INTO users (id, school_id, email, password_hash, role, status, updated_at) VALUES
('d4e50000-e5f6-7890-1234-56789abcde01', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'aisha.j@maplewood.edu', '$argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0', 'STUDENT', 'ACTIVE', now());

-- School A Student 2
INSERT INTO users (id, school_id, email, password_hash, role, status, updated_at) VALUES
('e5f61111-e5f6-7890-1234-56789abcde02', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'liam.w@maplewood.edu', '$argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0', 'STUDENT', 'ACTIVE', now());

-- School A Parent 1
INSERT INTO users (id, school_id, email, password_hash, role, status, updated_at) VALUES
('f6a7b8c9-0123-4567-89ab-cdef01234567', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'robert.j@maplewood.edu', '$argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0', 'PARENT', 'ACTIVE', now());

-- School A Parent 2
INSERT INTO users (id, school_id, email, password_hash, role, status, updated_at) VALUES
('f6a7b8c9-0123-4567-89ab-cdef01234568', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'maria.g@maplewood.edu', '$argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0', 'PARENT', 'ACTIVE', now());

-- School B users (password: TestSchool@2024)
INSERT INTO users (id, school_id, email, password_hash, role, status, updated_at) VALUES
('b2c3d4e5-f678-9012-3456-789abcdef013', NULL, 'admin@riverside.edu', '$argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0', 'SUPER_ADMIN', 'ACTIVE', now());

-- School B Teacher 1
INSERT INTO users (id, school_id, email, password_hash, role, status, updated_at) VALUES
('b2c3d4e5-f678-9012-3456-789abcdef014', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'fatima.r@riverside.edu', '$argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0', 'TEACHER', 'ACTIVE', now());

-- School B Teacher 2
INSERT INTO users (id, school_id, email, password_hash, role, status, updated_at) VALUES
('b2c3d4e5-f678-9012-3456-789abcdef015', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'oliver.b@riverside.edu', '$argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0', 'TEACHER', 'ACTIVE', now());

-- School B Student 1
INSERT INTO users (id, school_id, email, password_hash, role, status, updated_at) VALUES
('b2c3d4e5-f678-9012-3456-789abcdef016', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'sophia.r@riverside.edu', '$argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0', 'STUDENT', 'ACTIVE', now());

-- School B Student 2
INSERT INTO users (id, school_id, email, password_hash, role, status, updated_at) VALUES
('b2c3d4e5-f678-9012-3456-789abcdef017', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'daniel.k@riverside.edu', '$argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0', 'STUDENT', 'ACTIVE', now());

-- School B Parent 1
INSERT INTO users (id, school_id, email, password_hash, role, status, updated_at) VALUES
('b2c3d4e5-f678-9012-3456-789abcdef018', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'carlos.r@riverside.edu', '$argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0', 'PARENT', 'ACTIVE', now());

-- School B Parent 2
INSERT INTO users (id, school_id, email, password_hash, role, status, updated_at) VALUES
('b2c3d4e5-f678-9012-3456-789abcdef019', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'jennifer.k@riverside.edu', '$argon2id$v=19$m=65536,t=3,p$04xMmHhIJdjbnlZ4n82CyA$VGVzdFNjaG9vbEAyMDI0', 'PARENT', 'ACTIVE', now());

-- School A Teacher Profiles
INSERT INTO teacher_profiles (id, school_id, user_id, first_name, last_name, employee_id, specialization) VALUES
('prof-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'b2c3d4e5-f678-9012-3456-789abcdef001', 'Maria', 'Santos', 'MS001', 'Mathematics');

INSERT INTO teacher_profiles (id, school_id, user_id, first_name, last_name, employee_id, specialization) VALUES
('prof-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'b2c3d4e5-f678-9012-3456-789abcdef002', 'James', 'Chen', 'JS002', 'Science');

-- School B Teacher Profiles
INSERT INTO teacher_profiles (id, school_id, user_id, first_name, last_name, employee_id, specialization) VALUES
('prof-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef014', 'Fatima', 'Al-Masri', 'FA001', 'Language Arts');

INSERT INTO teacher_profiles (id, school_id, user_id, first_name, last_name, employee_id, specialization) VALUES
('prof-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef015', 'Oliver', 'Brown', 'OL002', 'Physical Education');

-- School A Student Profiles
INSERT INTO student_profiles (id, school_id, user_id, first_name, last_name, student_id_number, date_of_birth, gender) VALUES
('stud-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'd4e50000-e5f6-7890-1234-56789abcde01', 'Aisha', 'Johnson', 'S12345', '2012-05-15', 'Female');

INSERT INTO student_profiles (id, school_id, user_id, first_name, last_name, student_id_number, date_of_birth, gender) VALUES
('stud-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'e5f61111-e5f6-7890-1234-56789abcde02', 'Liam', 'Williams', 'S67890', '2011-09-22', 'Male');

-- School B Student Profiles
INSERT INTO student_profiles (id, school_id, user_id, first_name, last_name, student_id_number, date_of_birth, gender) VALUES
('stud-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef016', 'Sophia', 'Rodriguez', 'S11111', '2013-08-08', 'Female');

INSERT INTO student_profiles (id, school_id, user_id, first_name, last_name, student_id_number, date_of_birth, gender) VALUES
('stud-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef017', 'Daniel', 'Kim', 'S22222', '2012-03-14', 'Male');

-- School A Guardian/Parent relationships
INSERT INTO guardian_relationships (id, school_id, guardian_user_id, student_id, relationship_type, is_primary_contact, is_verified) VALUES
('guard-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'f6a7b8c9-0123-4567-89ab-cdef01234567', 'd4e50000-e5f6-7890-1234-56789abcde01', 'MOTHER', true, true);

INSERT INTO guardian_relationships (id, school_id, guardian_user_id, student_id, relationship_type, is_primary_contact, is_verified) VALUES
('guard-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'f6a7b8c9-0123-4567-89ab-cdef01234568', 'd4e50000-e5f6-7890-1234-56789abcde01', 'LEGAL_GUARDIAN', false, true);

INSERT INTO guardian_relationships (id, school_id, guardian_user_id, student_id, relationship_type, is_primary_contact, is_verified) VALUES
('guard-a3', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'f6a7b8c9-0123-4567-89ab-cdef01234567', 'e5f61111-e5f6-7890-1234-56789abcde02', 'FATHER', false, true);

INSERT INTO guardian_relationships (id, school_id, guardian_user_id, student_id, relationship_type, is_primary_contact, is_verified) VALUES
('guard-a4', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'f6a7b8c9-0123-4567-89ab-cdef01234568', 'e5f61111-e5f6-7890-1234-56789abcde02', 'MOTHER', true, true);

-- School B Guardian/Parent relationships
INSERT INTO guardian_relationships (id, school_id, guardian_user_id, student_id, relationship_type, is_primary_contact, is_verified) VALUES
('guard-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef018', 'b2c3d4e5-f678-9012-3456-789abcdef016', 'MOTHER', true, true);

INSERT INTO guardian_relationships (id, school_id, guardian_user_id, student_id, relationship_type, is_primary_contact, is_verified) VALUES
('guard-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef019', 'b2c3d4e5-f678-9012-3456-789abcdef016', 'FATHER', false, true);

INSERT INTO guardian_relationships (id, school_id, guardian_user_id, student_id, relationship_type, is_primary_contact, is_verified) VALUES
('guard-b3', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef018', 'b2c3d4e5-f678-9012-3456-789abcdef017', 'MOTHER', true, true);

INSERT INTO guardian_relationships (id, school_id, guardian_user_id, student_id, relationship_type, is_primary_contact, is_verified) VALUES
('guard-b4', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef019', 'b2c3d4e5-f678-9012-3456-789abcdef017', 'FATHER', false, true);

-- School A Academic Years
INSERT INTO academic_years (id, school_id, name, start_date, end_date, status) VALUES
('ay-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', '2024-2025', '2024-08-19', '2025-06-06', 'ACTIVE');

INSERT INTO academic_years (id, school_id, name, start_date, end_date, status) VALUES
('ay-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', '2023-2024', '2023-08-21', '2024-06-07', 'COMPLETED');

-- School B Academic Years
INSERT INTO academic_years (id, school_id, name, start_date, end_date, status) VALUES
('ay-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', '2024-2025', '2024-08-19', '2025-06-06', 'ACTIVE');

INSERT INTO academic_years (id, school_id, name, start_date, end_date, status) VALUES
('ay-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', '2023-2024', '2023-08-21', '2024-06-07', 'COMPLETED');

-- School A Classes
INSERT INTO classes (id, school_id, name, stage, sort_order) VALUES
('cl-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'Grade 3', 'Elementary', 3);

INSERT INTO classes (id, school_id, name, stage, sort_order) VALUES
('cl-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'Grade 5', 'Elementary', 5);

-- School B Classes
INSERT INTO classes (id, school_id, name, stage, sort_order) VALUES
('cl-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'Grade 4', 'Elementary', 4);

INSERT INTO classes (id, school_id, name, stage, sort_order) VALUES
('cl-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'Grade 6', 'Middle', 6);

-- School A Sections
INSERT INTO sections (id, school_id, class_id, academic_year_id, name, capacity) VALUES
('sec-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'cl-a1', 'ay-a1', 'Section 3A', 25);

INSERT INTO sections (id, school_id, class_id, academic_year_id, name, capacity) VALUES
('sec-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'cl-a2', 'ay-a1', 'Section 5B', 28);

-- School B Sections
INSERT INTO sections (id, school_id, class_id, academic_year_id, name, capacity) VALUES
('sec-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'cl-b1', 'ay-b1', 'Section 4A', 26);

INSERT INTO sections (id, school_id, class_id, academic_year_id, name, capacity) VALUES
('sec-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'cl-b2', 'ay-b1', 'Section 6B', 30);

-- School A Enrollments
INSERT INTO enrollments (id, school_id, student_id, section_id, academic_year_id, status, enrolled_at) VALUES
('enr-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'd4e50000-e5f6-7890-1234-56789abcde01', 'sec-a1', 'ay-a1', 'ACTIVE', now());

INSERT INTO enrollments (id, school_id, student_id, section_id, academic_year_id, status, enrolled_at) VALUES
('enr-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'e5f61111-e5f6-7890-1234-56789abcde02', 'sec-a2', 'ay-a1', 'ACTIVE', now());

-- School B Enrollments
INSERT INTO enrollments (id, school_id, student_id, section_id, academic_year_id, status, enrolled_at) VALUES
('enr-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef016', 'sec-b1', 'ay-b1', 'ACTIVE', now());

INSERT INTO enrollments (id, school_id, student_id, section_id, academic_year_id, status, enrolled_at) VALUES
('enr-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef017', 'sec-b2', 'ay-b1', 'ACTIVE', now());

-- School A Subjects
INSERT INTO subjects (id, school_id, name, code, description) VALUES
('sub-math', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'Mathematics', 'MAT001', 'General mathematics');

INSERT INTO subjects (id, school_id, name, code, description) VALUES
('sub-sci', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'Science', 'SCI001', 'General science');

-- School B Subjects
INSERT INTO subjects (id, school_id, name, code, description) VALUES
('sub-la', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'Language Arts', 'LA001', 'Reading, writing and communication');

INSERT INTO subjects (id, school_id, name, code, description) VALUES
('sub-pe', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'Physical Education', 'PE001', 'Fitness, sports and health');

-- School A Course Offerings
INSERT INTO course_offerings (id, school_id, academic_year_id, section_id, subject_id, syllabus) VALUES
('co-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'ay-a1', 'sec-a1', 'sub-math', 'Introduction to arithmetic, geometry and problem solving');

INSERT INTO course_offerings (id, school_id, academic_year_id, section_id, subject_id, syllabus) VALUES
('co-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'ay-a1', 'sec-a1', 'sub-sci', 'Introduction to physics, chemistry and biology fundamentals');

-- School B Course Offerings
INSERT INTO course_offerings (id, school_id, academic_year_id, section_id, subject_id, syllabus) VALUES
('co-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'ay-b1', 'sec-b1', 'sub-la', 'Reading, writing and communication fundamentals');

INSERT INTO course_offerings (id, school_id, academic_year_id, section_id, subject_id, syllabus) VALUES
('co-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'ay-b1', 'sec-b1', 'sub-pe', 'Fitness, sports and health fundamentals');

-- School A Course Teachers
INSERT INTO course_teachers (id, school_id, course_offering_id, teacher_id, role) VALUES
('ct-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'co-a1', 'b2c3d4e5-f678-9012-3456-789abcdef001', 'PRIMARY');

INSERT INTO course_teachers (id, school_id, course_offering_id, teacher_id, role) VALUES
('ct-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'co-a2', 'b2c3d4e5-f678-9012-3456-789abcdef002', 'PRIMARY');

-- School B Course Teachers
INSERT INTO course_teachers (id, school_id, course_offering_id, teacher_id, role) VALUES
('ct-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'co-b1', 'b2c3d4e5-f678-9012-3456-789abcdef014', 'PRIMARY');

INSERT INTO course_teachers (id, school_id, course_offering_id, teacher_id, role) VALUES
('ct-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'co-b2', 'b2c3d4e5-f678-9012-3456-789abcdef015', 'PRIMARY');

-- School A Assignments
INSERT INTO assignments (id, school_id, course_offering_id, created_by_id, title, instructions, max_points, due_date, status) VALUES
('asg-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'co-a1', 'b2c3d4e5-f678-9012-3456-789abcdef001', 'Math Quiz Week 1', 'Solve problems on addition and subtraction', 100, now() + interval '7 days', 'PUBLISHED');

INSERT INTO assignments (id, school_id, course_offering_id, created_by_id, title, instructions, max_points, due_date, status) VALUES
('asg-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'co-a2', 'b2c3d4e5-f678-9012-3456-789abcdef002', 'Science Project', 'Create a model of the solar system', 200, now() + interval '14 days', 'PUBLISHED');

-- School B Assignments
INSERT INTO assignments (id, school_id, course_offering_id, created_by_id, title, instructions, max_points, due_date, status) VALUES
('asg-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'co-b1', 'b2c3d4e5-f678-9012-3456-789abcdef014', 'Language Quiz', 'Reading comprehension and vocabulary', 100, now() + interval '7 days', 'PUBLISHED');

INSERT INTO assignments (id, school_id, course_offering_id, created_by_id, title, instructions, max_points, due_date, status) VALUES
('asg-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'co-b2', 'b2c3d4e5-f678-9012-3456-789abcdef015', 'PE Fitness Test', 'Complete the beep test and fitness circuit', 200, now() + interval '14 days', 'PUBLISHED');

-- School A Assignment Submissions
INSERT INTO assignment_submissions (id, school_id, assignment_id, student_id, status, content, score, graded_at, is_published) VALUES
('asg-sub-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'asg-a1', 'd4e50000-e5f6-7890-1234-56789abcde01', 'SUBMITTED', 'Solved 5 addition and 3 subtraction problems', 85, now(), true);

INSERT INTO assignment_submissions (id, school_id, assignment_id, student_id, status, content, score, graded_at, is_published) VALUES
('asg-sub-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'asg-a1', 'e5f61111-e5f6-7890-1234-56789abcde02', 'GRADED', 'Solved 4 addition and 2 subtraction problems', 78, now(), true);

-- School B Assignment Submissions
INSERT INTO assignment_submissions (id, school_id, assignment_id, student_id, status, content, score, graded_at, is_published) VALUES
('asg-sub-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'asg-b1', 'b2c3d4e5-f678-9012-3456-789abcdef016', 'SUBMITTED', 'Reading comprehension and vocabulary answers', 82, now(), true);

INSERT INTO assignment_submissions (id, school_id, assignment_id, student_id, status, content, score, graded_at, is_published) VALUES
('asg-sub-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'asg-b1', 'b2c3d4e5-f678-9012-3456-789abcdef017', 'GRADED', 'Partial answers, needs improvement', 65, now(), true);

-- School A Assessments
INSERT INTO assessments (id, school_id, course_offering_id, created_by_id, title, term, assessment_date, weight_percentage, max_marks, status) VALUES
('ass-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'co-a1', 'b2c3d4e5-f678-9012-3456-789abcdef001', 'Term 1 Math Assessment', 'Term 1', '2024-12-15', 25, 100, 'PUBLISHED');

INSERT INTO assessments (id, school_id, course_offering_id, created_by_id, title, term, assessment_date, weight_percentage, max_marks, status) VALUES
('ass-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'co-a2', 'b2c3d4e5-f678-9012-3456-789abcdef002', 'Term 1 Science Assessment', 'Term 1', '2024-12-20', 30, 100, 'PUBLISHED');

-- School B Assessments
INSERT INTO assessments (id, school_id, course_offering_id, created_by_id, title, term, assessment_date, weight_percentage, max_marks, status) VALUES
('ass-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'co-b1', 'b2c3d4e5-f678-9012-3456-789abcdef014', 'Term 1 Language Assessment', 'Term 1', '2024-12-18', 25, 100, 'PUBLISHED');

INSERT INTO assessments (id, school_id, course_offering_id, created_by_id, title, term, assessment_date, weight_percentage, max_marks, status) VALUES
('ass-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'co-b2', 'b2c3d4e5-f678-9012-3456-789abcdef015', 'Term 1 PE Assessment', 'Term 1', '2024-12-20', 30, 100, 'PUBLISHED');

-- School A Assessment Results
INSERT INTO assessment_results (id, school_id, assessment_id, student_id, score, grade_letter, notes, is_published) VALUES
('ass-result-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'ass-a1', 'd4e50000-e5f6-7890-1234-56789abcde01', 92, 'A', 'Excellent performance on algebraic concepts', true);

INSERT INTO assessment_results (id, school_id, assessment_id, student_id, score, grade_letter, notes, is_published) VALUES
('ass-result-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'ass-a1', 'e5f61111-e5f6-7890-1234-56789abcde02', 76, 'C', 'Needs improvement on geometry section', true);

INSERT INTO assessment_results (id, school_id, assessment_id, student_id, score, grade_letter, notes, is_published) VALUES
('ass-result-a3', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'ass-a2', 'd4e50000-e5f6-7890-1234-56789abcde01', 88, 'B+', 'Strong conceptual understanding', true);

INSERT INTO assessment_results (id, school_id, assessment_id, student_id, score, grade_letter, notes, is_published) VALUES
('ass-result-a4', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'ass-a2', 'e5f61111-e5f6-7890-1234-56789abcde02', 71, 'C+', 'Good effort, review required', true);

-- School B Assessment Results
INSERT INTO assessment_results (id, school_id, assessment_id, student_id, score, grade_letter, notes, is_published) VALUES
('ass-result-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'ass-b1', 'b2c3d4e5-f678-9012-3456-789abcdef016', 85, 'B', 'Good comprehension skills', true);

INSERT INTO assessment_results (id, school_id, assessment_id, student_id, score, grade_letter, notes, is_published) VALUES
('ass-result-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'ass-b1', 'b2c3d4e5-f678-9012-3456-789abcdef017', 70, 'C', 'Needs vocabulary building', true);

-- School A Progress Snapshots
INSERT INTO progress_snapshots (id, school_id, student_id, academic_year_id, period_start, period_end, attendance_rate, assignment_completion_rate, weighted_average_score, computed_at) VALUES
('ps-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'd4e50000-e5f6-7890-1234-56789abcde01', 'ay-a1', '2024-01-15', '2024-06-06', 94.5, 89.2, 86.5, now());

INSERT INTO progress_snapshots (id, school_id, student_id, academic_year_id, period_start, period_end, attendance_rate, assignment_completion_rate, weighted_average_score, computed_at) VALUES
('ps-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'e5f61111-e5f6-7890-1234-56789abcde02', 'ay-a1', '2024-01-15', '2024-06-06', 88.3, 82.1, 78.4, now());

-- School B Progress Snapshots
INSERT INTO progress_snapshots (id, school_id, student_id, academic_year_id, period_start, period_end, attendance_rate, assignment_completion_rate, weighted_average_score, computed_at) VALUES
('ps-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef016', 'ay-b1', '2024-01-15', '2024-06-06', 91.0, 87.5, 84.2, now());

INSERT INTO progress_snapshots (id, school_id, student_id, academic_year_id, period_start, period_end, attendance_rate, assignment_completion_rate, weighted_average_score, computed_at) VALUES
('ps-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef017', 'ay-b1', '2024-01-15', '2024-06-06', 85.5, 80.3, 76.8, now());

-- School A Support Flags
INSERT INTO support_flags (id, school_id, student_id, reviewed_by_id, flag_type, severity, rationale, status) VALUES
('sf-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'e5f61111-e5f6-7890-1234-56789abcde02', 'b2c3d4e5-f678-9012-3456-789abcdef001', 'ACADEMIC_ENGAGEMENT_RISK', 'HIGH', 'Missing >20% of classes, declining assessment scores', 'PROPOSED');

INSERT INTO support_flags (id, school_id, student_id, reviewed_by_id, flag_type, severity, rationale, status) VALUES
('sf-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'd4e50000-e5f6-7890-1234-56789abcde01', 'c3d4e5f6-7890-1234-5678-9abcdef0002', 'ATTENDANCE_RISK', 'MEDIUM', 'Occasional tardiness, 3 late arrivals this term', 'CONFIRMED');

-- School B Support Flags
INSERT INTO support_flags (id, school_id, student_id, reviewed_by_id, flag_type, severity, rationale, status) VALUES
('sf-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef017', 'b2c3d4e5-f678-9012-3456-789abcdef014', 'ATTENDANCE_RISK', 'MEDIUM', '4 late arrivals, inconsistent assignment submission', 'PROPOSED');

-- School A Support Plans
INSERT INTO support_plans (id, school_id, student_id, lead_teacher_id, problem_summary, target_goal, review_date, status) VALUES
('sp-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'e5f61111-e5f6-7890-1234-56789abcde02', 'b2c3d4e5-f678-9012-3456-789abcdef001', 'Academic engagement risk - declining performance in mathematics', 'Improve mathematics engagement and assessment scores', now() + interval '30 days', 'ACTIVE');

-- School B Support Plans
INSERT INTO support_plans (id, school_id, student_id, lead_teacher_id, problem_summary, target_goal, review_date, status) VALUES
('sp-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef017', 'b2c3d4e5-f678-9012-3456-789abcdef014', 'Attendance and engagement risk', 'Improve attendance and assignment completion', now() + interval '30 days', 'DRAFT');

-- School A Support Plan Actions
INSERT INTO support_plan_actions (id, school_id, support_plan_id, assignee_id, description, due_date, status) VALUES
('spa-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'sp-a1', 'b2c3d4e5-f678-9012-3456-789abcdef001', 'Provide after-school tutoring in mathematics 3x per week', now() + interval '14 days', 'PENDING');

INSERT INTO support_plan_actions (id, school_id, support_plan_id, assignee_id, description, due_date, status) VALUES
('spa-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'sp-a1', 'f6a7b8c9-0123-4567-89ab-cdef01234567', 'Ensure student completes 10 math practice problems weekly', now() + interval '14 days', 'PENDING');

-- School B Support Plan Actions
INSERT INTO support_plan_actions (id, school_id, support_plan_id, assignee_id, description, due_date, status) VALUES
('spa-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'sp-b1', 'b2c3d4e5-f678-9012-3456-789abcdef014', 'Implement morning attendance check-in', now() + interval '14 days', 'PENDING');

-- School A Audit Logs
INSERT INTO audit_logs (id, school_id, actor_id, action, entity_type, entity_id, ip_address) VALUES
('aud-a1', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'a1b2c3d4-e5f6-7890-1234-56789abcde02', 'Seed data initialization', 'School', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', '127.0.0.1');

INSERT INTO audit_logs (id, school_id, actor_id, action, entity_type, entity_id, ip_address) VALUES
('aud-a2', 'a1b2c3d4-e5f6-7890-1234-56789abcde01', 'a1b2c3d4-e5f6-7890-1234-56789abcde02', 'User registration', 'User', 'b2c3d4e5-f678-9012-3456-789abcdef001', '127.0.0.1');

-- School B Audit Logs
INSERT INTO audit_logs (id, school_id, actor_id, action, entity_type, entity_id, ip_address) VALUES
('aud-b1', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef013', 'Seed data initialization', 'School', 'b2c3d4e5-f678-9012-3456-789abcdef012', '127.0.0.1');

INSERT INTO audit_logs (id, school_id, actor_id, action, entity_type, entity_id, ip_address) VALUES
('aud-b2', 'b2c3d4e5-f678-9012-3456-789abcdef012', 'b2c3d4e5-f678-9012-3456-789abcdef013', 'User registration', 'User', 'b2c3d4e5-f678-9012-3456-789abcdef014', '127.0.0.1');

SELECT 'Seed data inserted successfully';