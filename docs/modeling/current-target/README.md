# Sơ đồ Lingora

Sơ đồ thiết kế được giữ dưới dạng PlantUML và một bundle Draw.io.
Các sơ đồ CURRENT có ngày snapshot riêng, không thay thế [trạng thái triển khai](../../../plans/roadmap.md).
Sản phẩm dùng ba vai trò Learner/Teacher/Admin; xem [Use Case](../../use-case-specifications.md) và [ADR](../../../logs/decision-log.md).

- [Bundle Draw.io](lingora-all-diagrams.drawio)
- [Style PlantUML](style.puml)
- [Các view Use Case cho báo cáo](../report-usecases/README.md)
- [Ảnh render PNG/SVG của toàn bộ sơ đồ](../images/) — render lại bằng `java -jar plantuml.jar -tpng -o $PWD/docs/modeling/images $(find docs/modeling -name '*.puml' ! -name style.puml)`

## PlantUML sources

- [ACT-01-learner-onboarding](src/ACT-01-learner-onboarding.puml)
- [ACT-02-placement-assessment](src/ACT-02-placement-assessment.puml)
- [ACT-03-lesson-learning](src/ACT-03-lesson-learning.puml)
- [ACT-04-level-up-assessment](src/ACT-04-level-up-assessment.puml)
- [ACT-05-reassessment](src/ACT-05-reassessment.puml)
- [ACT-06-srs-review](src/ACT-06-srs-review.puml)
- [ACT-07-teacher-provisioning](src/ACT-07-teacher-provisioning.puml)
- [ACT-08-content-governance](src/ACT-08-content-governance.puml)
- [ACT-09-revision-replacement](src/ACT-09-revision-replacement.puml)
- [ACT-10-writing-practice](src/ACT-10-writing-practice.puml)
- [ACT-11-level-skip](src/ACT-11-level-skip.puml)
- [DATA-01-current-migration-erd](src/DATA-01-current-migration-erd.puml)
- [DATA-02-current-prisma-model](src/DATA-02-current-prisma-model.puml)
- [DATA-03-target-logical-erd](src/DATA-03-target-logical-erd.puml)
- [DEP-01-current-deployment](src/DEP-01-current-deployment.puml)
- [DEP-02-target-deployment](src/DEP-02-target-deployment.puml)
- [DOM-01-core-domain-model](src/DOM-01-core-domain-model.puml)
- [SEC-01-target-trust-boundary-dfd](src/SEC-01-target-trust-boundary-dfd.puml)
- [SEQ-01-login-authorization](src/SEQ-01-login-authorization.puml)
- [SEQ-02-teacher-provisioning](src/SEQ-02-teacher-provisioning.puml)
- [SEQ-03-assignment-authoring-submit](src/SEQ-03-assignment-authoring-submit.puml)
- [SEQ-04-review-approve-publish](src/SEQ-04-review-approve-publish.puml)
- [SEQ-05-revision-replacement](src/SEQ-05-revision-replacement.puml)
- [SEQ-06-lesson-exercise-submission](src/SEQ-06-lesson-exercise-submission.puml)
- [SEQ-07-assessment-submission](src/SEQ-07-assessment-submission.puml)
- [SEQ-08-srs-review](src/SEQ-08-srs-review.puml)
- [SEQ-09-disable-account-enforcement](src/SEQ-09-disable-account-enforcement.puml)
- [SEQ-10-writing-attempt-xp](src/SEQ-10-writing-attempt-xp.puml)
- [STA-01-account-status](src/STA-01-account-status.puml)
- [STA-02-assignment-lifecycle](src/STA-02-assignment-lifecycle.puml)
- [STA-03-content-revision-lifecycle](src/STA-03-content-revision-lifecycle.puml)
- [SYS-01-current-context](src/SYS-01-current-context.puml)
- [SYS-02-target-context](src/SYS-02-target-context.puml)
- [SYS-03-current-components](src/SYS-03-current-components.puml)
- [SYS-04-target-components](src/SYS-04-target-components.puml)
- [UC-01-target-overall](src/UC-01-target-overall.puml)
- [UC-02-target-learner](src/UC-02-target-learner.puml)
- [UC-03-target-teacher](src/UC-03-target-teacher.puml)
- [UC-04-target-admin](src/UC-04-target-admin.puml)
